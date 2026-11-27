/**
 * POST /api/v1/assistant — the only route to a model.
 *
 * GEMINI_API_KEY lives here and nowhere else. There is no client-side fix for
 * a shipped secret: obfuscation and encryption both fail because the app must
 * decrypt to use it. The only fix is that the key never ships.
 */

import type { RateLimitBinding } from '../limits.js';
import { checkLimits, RETRY_AFTER_SECONDS } from '../limits.js';
import type { ApiResult, RequestContext } from '../http.js';
import type { InlineImagePart } from '../gemini.js';
import {
  GENERAL_INSTRUCTION,
  REPHRASE_INSTRUCTION,
  RESTRICTED_INSTRUCTION,
  VISION_INSTRUCTION,
} from '../instructions.js';
import {
  classifyAssistantPolicy,
  detectQuestionLanguage,
  INVALID_ASSISTANT_IMAGE_ERROR,
  isClearCropCareQuestion,
  validateAssistantImage,
  validateAssistantReply,
  type AssistantImage,
} from '../validate.js';

export type AskResult = { ok: true; data: unknown } | { ok: false; status: number };
export type Turn = { role: 'user' | 'model'; text: string; image?: InlineImagePart['inlineData'] };
export type PhotoQuotaResult = { allowed: true } | { allowed: false; resetAt: string };

export interface AssistantContext extends RequestContext {
  accessToken?: string | null;
}

export interface AssistantDeps {
  limiter: RateLimitBinding;
  ask(instruction: string, turns: Turn[]): Promise<AskResult>;
  verifyToken?: (token: string) => Promise<string | null>;
  checkPhotoQuota?: (userId: string) => Promise<PhotoQuotaResult>;
  recordPhotoUpload?: (userId: string) => Promise<void>;
}

interface HistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface AssistantBody {
  mode?: string;
  question?: string;
  context?: string;
  scanContext?: unknown;
  verdict?: string | null;
  facts?: string[];
  curated?: string;
  history?: unknown;
  language?: unknown;
  image?: unknown;
  images?: unknown;
}

/** How many prior turns ride along, matching the app's own history window. */
const HISTORY_WINDOW = 10;
/** Per-turn ceiling. Well above any real chat turn, far below a quota-burning one. */
const MAX_TURN_TEXT = 4000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function safeAwarenessFallback(question: string, language: unknown): string {
  const filipino = detectQuestionLanguage(question, language) === 'FIL';
  const visibleFruitRisk = /\b(?:harvest(?:ed)?|picked|naani|ani|eat\w*|kainin|makakain|sell\w*|ibenta|benta)\b/i.test(question)
    && /\b(?:mold\w*|mould\w*|amag|inaamag|rot|rott\w*|bulok|nabubulok|puti[\s-]puti)\b/i.test(question);
  if (filipino) {
    const base = 'Maaaring maraming sanhi ang nakikitang sintomas at hindi nito natutukoy ang sakit. Ilarawan ito sa lokal na agriculturista o agricultural extension worker.';
    return visibleFruitRisk
      ? `${base} Huwag kainin o ibenta ang naaning prutas na may nakikitang amag o bulok; humingi ng payo sa lokal na eksperto.`
      : base;
  }
  const base = 'Visible plant symptoms can have several causes and cannot confirm a disease. Describe what you see to a local agriculturist or agricultural extension worker.';
  return visibleFruitRisk
    ? `${base} Do not eat or sell harvested fruit with visible mold or rot; seek local expert advice.`
    : base;
}

/**
 * Turns an untrusted `history` into turns worth forwarding.
 *
 * This route has no bearer check — only a device-id/IP throttle — so the
 * body is whatever a client chose to send. Left unchecked, `history` is an
 * unbounded prompt on someone else's Gemini quota, and a non-array value
 * makes `.map` throw a 500. Anything unrecognised is dropped, not rejected:
 * a malformed turn is not worth failing an otherwise answerable question.
 */
function historyTurns(raw: unknown): Turn[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((turn): turn is HistoryTurn => {
      if (turn === null || typeof turn !== 'object') return false;
      const { role, text } = turn as Record<string, unknown>;
      if (role !== 'user' && role !== 'assistant') return false;
      return typeof text === 'string' && text.length > 0 && text.length <= MAX_TURN_TEXT;
    })
    .slice(-HISTORY_WINDOW)
    .map((h): Turn => ({ role: h.role === 'assistant' ? 'model' : 'user', text: h.text }));
}

function mapUpstreamFailure(status: number): ApiResult {
  // Pass 429 through so the app degrades to curated wording, as it already does.
  if (status === 429) {
    return {
      status: 429,
      body: { error: 'quota exhausted' },
      headers: { 'Retry-After': String(RETRY_AFTER_SECONDS) },
    };
  }
  return { status: 502, body: { error: 'upstream error' } };
}

async function handleVisionAssistant(
  deps: AssistantDeps,
  body: AssistantBody,
  question: string,
  image: AssistantImage,
  ctx: AssistantContext,
): Promise<ApiResult> {
  if (!ctx.accessToken || !deps.verifyToken) {
    return { status: 401, body: { error: 'authentication required' } };
  }

  let userId: string | null;
  try {
    userId = await deps.verifyToken(ctx.accessToken);
  } catch {
    console.error('assistant: verifyToken failed');
    return { status: 502, body: { error: 'upstream unavailable' } };
  }
  if (!userId) {
    return { status: 401, body: { error: 'authentication required' } };
  }

  if (deps.checkPhotoQuota) {
    let quota: PhotoQuotaResult;
    try {
      quota = await deps.checkPhotoQuota(userId);
    } catch {
      console.error('assistant: checkPhotoQuota failed');
      return { status: 502, body: { error: 'upstream unavailable' } };
    }
    if (!quota.allowed) {
      return {
        status: 429,
        body: { error: 'weekly_photo_limit', reset_at: quota.resetAt },
      };
    }
  }

  const effectiveQuestion = question.trim()
    ? question
    : (body.language === 'FIL'
      ? 'Ilarawan ang nakikita sa larawan ng pananim na ito.'
      : 'Describe what is visible in this crop photo.');
  const context = typeof body.context === 'string' ? body.context : '';
  const scanContext = typeof body.scanContext === 'string' ? body.scanContext : '';
  const priorTurns = historyTurns(body.history);
  const turns: Turn[] = [
    ...priorTurns,
    {
      role: 'user',
      text: JSON.stringify({
        question: effectiveQuestion,
        context,
        scan_context: scanContext,
      }),
      image,
    },
  ];

  const result = await deps.ask(VISION_INSTRUCTION, turns);
  if (!result.ok) {
    return mapUpstreamFailure(result.status);
  }

  try {
    await deps.recordPhotoUpload?.(userId);
  } catch {
    console.error('assistant: recordPhotoUpload failed');
    return { status: 502, body: { error: 'upstream unavailable' } };
  }

  const quotaResetAt = new Date(Date.now() + SEVEN_DAYS_MS).toISOString();
  const validated = validateAssistantReply(result.data, 'vision');
  if (!validated.ok) {
    return {
      status: 200,
      body: {
        on_topic: true,
        text: safeAwarenessFallback(effectiveQuestion, body.language),
        policy: 'vision',
        warning: true,
        quota_reset_at: quotaResetAt,
      },
    };
  }

  return {
    status: 200,
    body: {
      ...validated.value,
      quota_reset_at: quotaResetAt,
    },
  };
}

export async function handleAssistant(
  deps: AssistantDeps,
  raw: unknown,
  ctx: AssistantContext,
): Promise<ApiResult> {
  const gate = await checkLimits(deps.limiter, 'chat', ctx.deviceId, ctx.ip);
  if (!gate.allowed) {
    return { status: 429, body: { error: 'rate limited' }, headers: { 'Retry-After': String(gate.retryAfter) } };
  }

  const body = (raw ?? {}) as AssistantBody;
  if (body.images !== undefined && body.images !== null) {
    return { status: 400, body: { error: INVALID_ASSISTANT_IMAGE_ERROR } };
  }
  const imageCheck = validateAssistantImage(body.image);
  if (!imageCheck.ok) {
    return { status: 400, body: { error: imageCheck.error } };
  }

  // Anything that is not exactly 'general' is treated as a rephrase, which is
  // the guarded tier. An unrecognised mode must not open the unguarded one.
  const general = body.mode === 'general';
  const question = typeof body.question === 'string' ? body.question : '';

  if (general && imageCheck.value !== null) {
    return handleVisionAssistant(deps, body, question, imageCheck.value, ctx);
  }

  const policy = general ? classifyAssistantPolicy(question) : null;
  if (general && policy === 'general' && !isClearCropCareQuestion(question, body.history)) {
    return { status: 200, body: { on_topic: false, text: '', policy: 'general', warning: false } };
  }
  const instruction = general
    ? policy === 'restricted' ? RESTRICTED_INSTRUCTION : GENERAL_INSTRUCTION
    : REPHRASE_INSTRUCTION;
  const payload = general
    ? { question, context: typeof body.context === 'string' ? body.context : '' }
    : { verdict: body.verdict ?? null, facts: body.facts ?? [], curated_wording: body.curated ?? '' };

  // History is a general-tier concept only: rephrase explains one scan's
  // verdict in isolation and is never part of a saved conversation thread.
  const priorTurns: Turn[] = general ? historyTurns(body.history) : [];
  const turns: Turn[] = [...priorTurns, { role: 'user', text: JSON.stringify(payload) }];

  const result = await deps.ask(instruction, turns);

  if (!result.ok) {
    return mapUpstreamFailure(result.status);
  }

  if (!general || policy === null) return { status: 200, body: result.data };

  const validated = validateAssistantReply(result.data, policy);
  if (policy === 'restricted' || (!validated.ok && validated.error === 'general reply contains restricted content')) {
    return {
      status: 200,
      body: {
        on_topic: true,
        text: safeAwarenessFallback(question, body.language),
        policy: 'restricted',
        warning: true,
      },
    };
  }
  if (validated.ok) return { status: 200, body: validated.value };
  return { status: 502, body: { error: 'invalid assistant response' } };
}
