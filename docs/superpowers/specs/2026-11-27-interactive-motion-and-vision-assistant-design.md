# PrutasAI Interactive Motion, Header Cleanup & Task-Routed Vision Assistant Design Spec

**Date:** 2026-11-27  
**Approved Visual & Behavioral Prototype:** `prutasai-interactive-prototype.html`

## 1. Goals & User-Confirmed Decisions

1. **Interactive Motion Without Re-Mount Flashing (`Animated` API):**
   - Use React Native's built-in `Animated` API (`useReducedMotion()` via `AccessibilityInfo.isReduceMotionEnabled()`, instant no-op in `NODE_ENV === 'test'` so Jest suites never leak timers) so Android and Web stay lightweight with zero extra native dependencies.
   - Screen transitions (`tab`, `push`, `pop`) run **strictly** when `nav.tab` or `currentRoute(nav)?.name` changes. Clicking buttons, toggling switches, changing crops, selecting rainfall bars, or sending chat messages inside a screen updates in place while preserving scroll position and never flashing or re-running entrance animations.
   - Tactile spring press scale (`0.97`) on primary/outline/subtle buttons and interactive cards; smooth Grad-CAM opacity crossfade, animated severity marker, and inline `FruitChip` expansion on `ResultScreen`; tap-to-focus ring and shutter flash on `CaptureScreen`; animated progress bar on `MonitoringScreen`; growing rainfall bars on `ClimateScreen`.
2. **Header Badge Removals & Monitoring 3-Photo Strip:**
   - Remove top header status badges on:
     - **AI Assistant (`ChatScreen`):** Remove `badge` (`chatModeOffline` / `chatModeOnline`) from `GreenTopCell`.
     - **Home (`HomeScreen`):** Remove `badge` (`prototypeLocalOffline` / `"Local-First Mode"`) from `GreenTopCell`.
     - **Camera (`CaptureScreen`):** Remove `camera-on-device-pill` (`captureOnDeviceBadge` / `"On-Device Scan"`).
     - **Scan Result (`ResultScreen` & `CaptureResultScreen`):** Remove `badge` (`captureOnDeviceBadge`) from `GreenTopCell`.
     - **Crop Encyclopedia (`VarietyInfoScreen`):** Ensure `GreenTopCell` renders zero status badges (`"Curated Local DB"` absent).
     - **Climate / Weather (`ClimateScreen`):** Remove `badge` (`freshness`) from `GreenTopCell`.
   - **Day 1 / 5 / 10 Monitoring (`MonitoringScreen`):** Display all three checkpoint photo slots side-by-side (`Day 1 Baseline`, `Day 5`, `Day 10`) in Section 2 (`Comparison with Day 1` / `Checkpoint Photos`). Never duplicate Day 5's photo into the Day 10 slot when Day 10 is unrecorded; show `monitoringNoPhotoYet` until Day 10 has its own staged or saved photo.
   - **Expanded Guidance on `ResultScreen`:** Keep `Cause`, `Prevention`, `Treatment`, and `Timing` expanded by default (no collapsed accordions).
3. **Result-to-Assistant Handoff (`"Ask Assistant About this Result"`):**
   - Button label on `ResultScreen` and `CaptureResultScreen` must display strictly **`"Ask Assistant About this Result"`** (localized in Filipino as `"Magtanong sa Assistant Tungkol sa Resultang Ito"`), with zero icons and zero parenthetical suffixes.
   - Clicking the button switches to the `chat` tab and **pre-attaches** the scan photo in the composer tray (does **not** auto-send) so the user can type their own question before pressing Send — provided the user is signed in, online, has Online AI Assistant enabled, and has not used their 1-photo-per-7-days quota.
   - When the 7-day photo quota is already used, or the user is signed out, offline, or has AI disabled, clicking `"Ask Assistant About this Result"` still opens the Assistant **without** the photo, pre-attaching the **text scan summary** alongside a localized notice explaining the 7-day cooldown, sign-in requirement, or offline status.
4. **AI Assistant 1-Photo Upload, Camera Capture, 7-Day `user_id` Quota & Cloud Sync:**
   - Maximum of **1 picture per message** in `ChatScreen`, supporting both **Take Photo (Camera)** (`CaptureTarget = { type: 'chatPhoto' }`) and **Choose from Gallery** (`expo-image-picker`).
   - Uploading a photo to the AI Assistant **requires signing in** (`user_id`) and an active internet connection (`aiAssistant` enabled). When offline, signed out, or on 7-day cooldown, the composer photo button is visually disabled with a clear inline status hint.
   - Enforce **1 photo upload per rolling 7 days per `user_id`** server-side in Supabase (`public.chat_photo_upload` table queried before calling Gemini, recorded only after an upstream `200` reply so upstream errors never consume quota).
   - Attached chat photos are uploaded to a **private user-scoped Supabase Storage bucket (`chat-photos`)** (`{user_id}/{conversation_id}/{message_uuid}.jpg`) enforced by RLS (`(storage.foldername(name))[1] = auth.uid()::text`) and synced across the user's devices via `conversation_message.image_path`. Regular orchard scan and monitoring photos remain strictly on-device (`PrivacyScreen` and `ConsentScreen` updated accordingly).
5. **Automatic Task-Based Google AI Studio Free-Tier Model Router & Vision Safety Guard:**
   - Automatically route requests on `/api/v1/assistant` by task modality, advancing on HTTP `429` or `404`:
     - **`TEXT_MODELS`** (`GEMINI_TEXT_MODELS` override) for `rephrase` and text-only `general` turns:
       `['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-2.5-flash-lite']`
     - **`VISION_MODELS`** (`GEMINI_VISION_MODELS` override) for `general` turns carrying `1` image (`inlineData`):
       `['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemma-4-26b-a4b-it']`
   - For `gemma-*` models, fold system instructions into the user prompt and strip optional markdown JSON fences before `JSON.parse`.
   - `VISION_INSTRUCTION` + `policy: 'vision'` validator allows Gemini to describe visible fruit/leaf features, general orchard sanitation/cultural care, and scan context while requiring a non-diagnostic disclaimer + local agriculturist referral and strictly rejecting chemical prescriptions or dosages (`fungicide`, `pesticide`, `mg`, `ml`, `grams`, `dose`, etc.).

## 2. Architecture & Data Boundaries

- **Client Motion (`app/src/ui/motion.tsx`):** Centralizes `useReducedMotion()`, `ScalePressable`, `RouteTransitionView`, and `AnimatedProgressBar` using React Native `Animated`.
- **Persistence (`app/src/core/db/migrations/010_chat_photo_attachments.sql` & `supabase/migrations/0009_chat_photos_and_quota.sql`):** Adds `local_image_uri`, `cloud_image_path`, and `scan_summary` to SQLite `conversation_message`, `chat_photo_quota_cache` locally, and `image_path`, `scan_summary`, `public.chat_photo_upload`, and private `chat-photos` bucket + RLS policies in Supabase.
- **API (`api/_lib/gemini.ts`, `api/_lib/handlers/assistant.ts`, `api/v1/assistant.ts`):** Keeps `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` server-only, verifies Supabase Bearer tokens on photo requests, checks/records 7-day `user_id` quota, and routes between `TEXT_MODELS` and `VISION_MODELS`.
