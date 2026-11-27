import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handlePreflight, send } from '../_lib/http.js';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (handlePreflight(req, res)) return;
  send(res, { status: 200, body: { ok: true } });
}
