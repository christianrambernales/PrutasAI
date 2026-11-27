/**
 * Gemini / Gemma call with task-based text/vision model fallback chains.
 *
 * Free-tier quota is per Google Cloud project, not per API key or model, but
 * each *model* still has its own daily/per-minute ceiling within that quota.
 * Advancing to the next model on a 429 or 404 spreads a single day's traffic
 * across several independent ceilings instead of stopping at the first one hit.
 *
 * Any other failure (bad request, malformed upstream response, network error)
 * is a problem a different model will not fix, so it is returned immediately.
 */

import type { AskResult, Turn } from './handlers/assistant.js';

const UPSTREAM = 'https://generativelanguage.googleapis.com/v1beta/models';

export const DEFAULT_TEXT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemma-4-26b-a4b-it',
  'gemma-4-31b-it',
  'gemini-2.5-flash-lite',
];

export const DEFAULT_VISION_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemma-4-26b-a4b-it',
];

export type InlineImagePart = {
  inlineData: {
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    data: string;
  };
};

export interface GeminiAskDeps {
  apiKey: string;
  models: string[];
  visionModels?: string[];
  fetchImpl?: typeof fetch;
}

function buildRequestBody(model: string, instruction: string, turns: Turn[]) {
  const isGemma = model.startsWith('gemma-');
  const firstUserIdx = turns.findIndex(t => t.role === 'user');
  const contents = turns.map((t, idx) => {
    const text =
      isGemma && idx === firstUserIdx
        ? `System instructions:\n${instruction}\n\n${t.text}`
        : t.text;
    const parts: Array<InlineImagePart | { text: string }> = [
      ...(t.image ? [{ inlineData: t.image }] : []),
      { text },
    ];
    return { role: t.role, parts };
  });

  if (isGemma) {
    return {
      contents,
      generationConfig: { temperature: 0.2 },
    };
  }

  return {
    systemInstruction: { parts: [{ text: instruction }] },
    contents,
    generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
  };
}

export function createGeminiAsk(
  deps: GeminiAskDeps,
): (instruction: string, turns: Turn[]) => Promise<AskResult> {
  const fetchImpl = deps.fetchImpl ?? fetch;

  return async function ask(instruction: string, turns: Turn[]): Promise<AskResult> {
    let last: AskResult = { ok: false, status: 502 };
    const hasImage = turns.some(t => Boolean(t.image));
    const pool = hasImage ? (deps.visionModels ?? DEFAULT_VISION_MODELS) : deps.models;

    for (const model of pool) {
      let response: Response;
      try {
        response = await fetchImpl(`${UPSTREAM}/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': deps.apiKey },
          body: JSON.stringify(buildRequestBody(model, instruction, turns)),
        });
      } catch (cause) {
        console.error('gemini: upstream fetch failed', model, cause);
        return { ok: false, status: 502 };
      }

      if (!response.ok) {
        last = { ok: false, status: response.status };
        if (response.status === 429 || response.status === 404) continue;
        return last;
      }

      const data = (await response.json().catch(() => null)) as
        | { candidates?: { content?: { parts?: { text?: string }[] } }[] }
        | null;
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text !== 'string') {
        console.error('gemini: upstream response missing text', model, data);
        return { ok: false, status: 502 };
      }

      const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
      try {
        return { ok: true, data: JSON.parse(cleaned) };
      } catch (cause) {
        console.error('gemini: upstream text was not valid JSON', model, cause);
        return { ok: false, status: 502 };
      }
    }

    return last;
  };
}
