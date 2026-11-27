import { supabaseClient } from '../auth/supabase';
import type { SqlDriver } from '../db/driver';
import { getSetting, loadSettings, setSetting, SETTING_KEYS } from '../db/repositories/settings';

interface RemotePreferenceRow {
  language: string | null;
  saved_location: { label: string; latitude: number; longitude: number } | null;
  use_location: boolean | null;
  ai_assistant: boolean | null;
}

export async function syncPreferencesForAccount(options: {
  db: SqlDriver;
  userId?: string;
}): Promise<{ synced: boolean }> {
  const { db, userId } = options;
  const supabase = supabaseClient();
  if (!supabase || !userId) return { synced: false };

  try {
    const { data: remote, error: fetchErr } = await supabase
      .from('user_preference')
      .select('language, saved_location, use_location, ai_assistant')
      .eq('user_id', userId)
      .maybeSingle<RemotePreferenceRow>();

    if (fetchErr) return { synced: false };

    const local = loadSettings(db);

    // Apply remote preferences if local has not explicitly set them yet
    if (remote) {
      if (!getSetting(db, SETTING_KEYS.language) && (remote.language === 'EN' || remote.language === 'FIL')) {
        setSetting(db, SETTING_KEYS.language, remote.language);
      }
      if (!getSetting(db, SETTING_KEYS.savedLocation) && remote.saved_location) {
        setSetting(db, SETTING_KEYS.savedLocation, JSON.stringify(remote.saved_location));
      }
      if (getSetting(db, SETTING_KEYS.useLocation) === null && typeof remote.use_location === 'boolean') {
        setSetting(db, SETTING_KEYS.useLocation, String(remote.use_location));
      }
      if (getSetting(db, SETTING_KEYS.aiAssistant) === null && typeof remote.ai_assistant === 'boolean') {
        setSetting(db, SETTING_KEYS.aiAssistant, String(remote.ai_assistant));
      }
    }

    const merged = loadSettings(db);
    const { error: upsertErr } = await supabase
      .from('user_preference')
      .upsert(
        {
          user_id: userId,
          language: merged.language ?? local.language ?? null,
          saved_location: merged.savedLocation ?? local.savedLocation ?? null,
          use_location: merged.useLocation ?? local.useLocation ?? null,
          ai_assistant: merged.aiAssistant ?? local.aiAssistant ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

    return { synced: !upsertErr };
  } catch {
    return { synced: false };
  }
}
