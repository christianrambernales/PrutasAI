import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleAssistant } from '../_lib/handlers/assistant.js';
import {
  createGeminiAsk,
  DEFAULT_TEXT_MODELS,
  DEFAULT_VISION_MODELS,
} from '../_lib/gemini.js';
import { bearerToken, clientIp, deviceIdOf, handlePreflight, send } from '../_lib/http.js';
import { createRateStore } from '../_lib/rateStore.js';
import { createSupabaseRateClient, serviceClient } from '../_lib/supabase.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function parseModels(raw: string | undefined): string[] | null {
  if (!raw) return null;
  const parsed = raw.split(',').map(m => m.trim()).filter(Boolean);
  return parsed.length > 0 ? parsed : null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'POST') return send(res, { status: 405, body: { error: 'method not allowed' } });

  const geminiKey = process.env.GEMINI_API_KEY;
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Fail closed: calling upstream without a key would look like an outage.
  if (!geminiKey || !url || !serviceKey) {
    return send(res, { status: 503, body: { error: 'server not configured' } });
  }

  const models =
    parseModels(process.env.GEMINI_TEXT_MODELS) ??
    parseModels(process.env.GEMINI_MODELS) ??
    DEFAULT_TEXT_MODELS;
  const visionModels = parseModels(process.env.GEMINI_VISION_MODELS) ?? DEFAULT_VISION_MODELS;
  const supabase = serviceClient({ SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey });

  const result = await handleAssistant(
    {
      limiter: createRateStore(createSupabaseRateClient(supabase)),
      ask: createGeminiAsk({ apiKey: geminiKey, models, visionModels }),
      async verifyToken(token) {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) return null;
        return data.user.id;
      },
      async checkPhotoQuota(userId) {
        const since = new Date(Date.now() - SEVEN_DAYS_MS).toISOString();
        const { data, error } = await supabase
          .from('chat_photo_upload')
          .select('created_at')
          .eq('user_id', userId)
          .gte('created_at', since)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error) throw new Error(error.message);
        if (!data) return { allowed: true };
        const createdMs = Date.parse(data.created_at);
        const resetAt = new Date((Number.isFinite(createdMs) ? createdMs : Date.now()) + SEVEN_DAYS_MS).toISOString();
        return { allowed: false, resetAt };
      },
      async recordPhotoUpload(userId) {
        const { error } = await supabase
          .from('chat_photo_upload')
          .insert({ user_id: userId });
        if (error) throw new Error(error.message);
      },
    },
    req.body,
    {
      deviceId: deviceIdOf(req.headers),
      ip: clientIp(req.headers),
      accessToken: bearerToken(req.headers),
    },
  );

  send(res, result);
}
