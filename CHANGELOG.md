# PrutasAI UI/UX Redesign Changelog

Date: 2026-11-15  
Branch: `Thesis_2_Prototype` (changes after baseline `f29cb2a`)  
Spec: `PRUTASAI_UIUX_TASK_BRIEF (1).md`  
Plan: `docs/superpowers/plans/2026-11-14-prutasai-uiux-redesign.md`

> [!IMPORTANT]
> **Non-ML State Disclosure:** No trained `.tflite` model weights are bundled in this build (`app/src/core/ml/manifest.json` and `verifiedModels.json` are empty). All non-ML UI/UX, local persistence, offline decision-support, monitoring, bilingual copy, and accessibility flows are complete and honest: no fabricated confidence percentages, lesion ratios, varieties, or scan IDs appear anywhere in production paths.

---

## 1. Corrections & Prototype-vs-Thesis Alignment (`C1` - `C15`)

| ID | Status | Commits / Files | Reason / Notes |
|---|---|---|---|
| `C1` | `done` | `fea28af`, `5a1deee` (`useCaptureRoute.ts`, `UnsupportedFruitScreen.tsx`, `FruitChip`) | Automatic detection contract retained; percentage shows only from real model output; below `0.85` confidence or non-supported crop routes to `unsupported-fruit`; `FruitChip` provides "Not right? Change". Flagged in Appendix A item 8 for thesis flowchart update. |
| `C2` | `partial` | `a99b02c`, `3549bd3`, `7e6bd58` (`cropMatrix.ts`, `CaptureResultScreen.tsx`, `VarietyInfoScreen.tsx`) | Removed variety outputs (`Carabao`, `Pico`, `Lakatan`, `Saba`, `Red Lady`) from scan/result/encyclopedia UI. Note: legacy Q&A helper keywords remain in internal `app/src/core/chat/answer.ts` and `intent.ts` (not shown in UI). |
| `C3` | `done` | `a99b02c`, `189aaa7`, `7e6bd58` (`cropMatrix.ts`, `strings.ts`, `en.json`, `fil.json`, `ModelStatusView.tsx`, `useHistoryFilters.ts`, `HistoryScreen.tsx`) | Enforced Section 3.2 / Table 3.3.6 matrix strictly (`banana`, `mango`, `papaya` and 7 classes only). Removed `Sigatoka` and banana `Ring Spot` from UI, filters, and model status. |
| `C4` | `done` | `c4ea8e6`, `3549bd3` (`HeatmapOverlay` in `DiagnosticWidgets.tsx`, `ResultScreen.tsx`) | Added toggleable Grad-CAM heatmap overlay control and bounding-box legend on the single `ResultScreen`, showing an explicit unavailable state when no model overlay exists. |
| `C5` | `done` | `7e6bd58`, `791b028` (`AppNavigator.tsx`, `LoginScreen.tsx`, `SignUpScreen.tsx`, `ForgotPasswordScreen.tsx`, `EmailConfirmationScreen.tsx`, `AccountScreen.tsx`) | Retained auth screens (login, sign up without role selection, password reset, email confirmation) alongside optional offline guest usage (`Continue offline`). |
| `C6` | `done` | `b2e70e7`, `d4ba9ce` (`MonitoringScreen.tsx`, `MonitoringListScreen.tsx`, `useMonitoring.ts`, `useMonitoringList.ts`, `monitoringViewModel.ts`, `monitoring.ts`) | Replaced hardcoded `MON-042`/`MON-038` mocks with real baseline vs. re-scan comparison, derived `improving`/`worsening`/`stable` trend, Day 1/5/10 timestamped progress, and optional manual observation note. |
| `C7` | `done` | `7e6bd58` (`ChatScreen.tsx`, `strings.ts`) | Labeled header mode explicitly as `"Online: AI-generated from the knowledge base"` vs. `"Offline: stored remedies"` and removed `"DA/BPI Curated Assistant"` wording. |
| `C8` | `done` | `7e6bd58` (`PrivacyScreen.tsx`, `strings.ts`, `AccountScreen.tsx`, `routes.tsx`) | Removed absolute `"100% offline"` claims; added `PrivacyScreen` accurately stating photos stay on-device, scan metadata/chat history sync when signed in, chat prompts go to Gemini when online, and coarse location goes to Open-Meteo when fetching weather. |
| `C9` | `done` | `acb6298`, `a99b02c`, `c4ea8e6` (`tokens.ts`, `cropMatrix.ts`, `SeverityBadge`) | Renamed `early` to `mild`; severity (`mild`, `moderate`, `severe`) uses icon + color + localized text everywhere. |
| `C10` | `done` | `7e6bd58` (`ModelStatusView.tsx`, `AccountScreen.tsx`, `routes.tsx`) | Rewrote About / Model Info screen in plain language matching the thesis 4-stage pipeline (`Fruit verification`, `Disease detection`, `Heatmap region display`, `Severity estimate`), accessible via Account instead of developer settings. |
| `C11` | `done` | `a99b02c`, `3549bd3` (`cropMatrix.ts`, `ResultScreen.tsx`) | Added dedicated `awareness` template for `Fruit Rot` and `Stem End Rot` displaying only awareness guidance with no severity grade and no treatment regimen. |
| `C12` | `done` | `fea28af`, `5a1deee` (`CameraCapture.tsx`, `scanStateMachine.ts`) | Added live/prop-driven `distanceStatus` (`optimal`, `too-close`, `too-far`) feedback that blocks shutter capture and guides user to optimal distance. |
| `C13` | `done` | `3549bd3` (`ResultScreen.tsx`, `strings.ts`) | Added chemical safety warning and `"Consult a qualified agricultural officer"` reminder plus weather-adjusted spray timing card showing an explicit `"needs internet"` fallback when offline. |
| `C14` | `done` | `189aaa7`, `7e6bd58` (`strings.ts`, `PrivacyScreen.tsx`, `ModelStatusView.tsx`, `AccountScreen.tsx`) | Replaced developer jargon (`SQLite`, `YOLOv11`, `YOLO`, `Record ID`, `Geo-tag`, `weights`) in user-facing copy with plain terms (`Saved on this phone`, `Approximate location`, etc.). |
| `C15` | `done` | `acb6298` through current `HEAD` | Built cleanly using React Native, Expo, TypeScript, and the existing repository architecture (`core/`, `features/`, `ui/`). |

---

## 2. Findings Backlog (`P0`, `P1`, `P2`)

### P0: Truth, Thesis Alignment, Core Flow

| ID | Status | Commits / Files | Reason / Notes |
|---|---|---|---|
| `P0-1` | `done` | `fea28af`, `5a1deee`, `3549bd3` (`useCaptureRoute.ts`, `UnsupportedFruitScreen.tsx`, `CaptureResultScreen.tsx`, `FruitChip`) | Automatic detection only uses real model outputs; no hardcoded `96%` or `14.17` coordinates; `FruitChip` exposes `"Not right? Change"`; confidence `< 0.85` or unsupported crop routes to `UnsupportedFruitScreen`. |
| `P0-2` | `done` | `fea28af`, `5a1deee` (`scanStateMachine.ts`, `CameraCapture.tsx`, `CaptureResultScreen.tsx`, `UnsupportedFruitScreen.tsx`) | Implemented explicit scan state machine (`capturing`, `reviewing`, `detecting`, `unsupported-fruit`, `result-disease`, `result-awareness`, `result-healthy`, `no-model`, `error`) with zero dead ends and zero `[Demo Test]` buttons. |
| `P0-3` | `done` | `a99b02c`, `3549bd3` (`cropMatrix.ts`, `ResultScreen.tsx`, `DiagnosticWidgets.tsx`) | Single-screen result layout with `disease`, `awareness`, and `healthy` templates, toggleable `HeatmapOverlay`, severity legend, cause/prevention/treatment/timing, chemical safety line, and `"Start monitoring"` CTA. Matrix enforced in both `cropMatrix.ts` and UI routing. |
| `P0-4` | `done` | `a99b02c`, `189aaa7`, `7e6bd58` (`cropMatrix.ts`, `strings.ts`, `VarietyInfoScreen.tsx`, `ModelStatusView.tsx`) | Removed out-of-scope leaf diseases (`Sigatoka`), banana `Ring Spot`, and variety detection labels from all UI screens and dictionaries. |
| `P0-5` | `done` | `fea28af`, `5a1deee`, `3549bd3` (`useCaptureRoute.ts`, `CaptureResultScreen.tsx`, `acceptanceSuite.test.tsx`) | Photo stays staged on disk until user picks `Save photo` (inserts 1 DB row) or `Discard` (0 DB rows, cleans up staged photo). Removed auto-save of `SCAN-2026-0043`. |
| `P0-6` | `done` | `7e6bd58` (`ChatScreen.tsx`, `ClimateScreen.tsx`, `strings.ts`) | Chat header shows real online AI vs. offline stored mode and `"Do not enter personal or sensitive information"` notice; no fabricated `"DA/BPI"` or `"PAGASA"` advice citations appear. |
| `P0-7` | `done` | `7e6bd58` (`PrivacyScreen.tsx`, `strings.ts`) | Added dedicated `PrivacyScreen` disclosing device photo storage, metadata sync, Gemini chat transmission, and coarse weather location. |
| `P0-8` | `done` | `b2e70e7`, `d4ba9ce` (`MonitoringListScreen.tsx`, `MonitoringScreen.tsx`, `useMonitoring.ts`, `useMonitoringList.ts`) | Sessions open by exact `sessionId` with real Day 1/5/10 checkpoints, baseline-vs-latest comparison, and timestamp-derived progress percentages. Note: `useCaptureRoute.ts` creates scan + session sequentially (`progress.md` Task 7 minor note). |

### P1: Accessibility, Language, Structure

| ID | Status | Commits / Files | Reason / Notes |
|---|---|---|---|
| `P1-1` | `done` | `c4ea8e6`, `3e0978b`, `fea28af`, `7e6bd58` (`controls.tsx`, `chrome.tsx`, `ChatScreen.tsx`, `HistoryScreen.tsx`, `UnsupportedFruitScreen.tsx`) | Enforced `minHeight: 48` / `minWidth: 48` across interactive buttons, icon buttons, filter chips, segmented tabs, nav items, and list actions with `>= 8dp` spacing. |
| `P1-2` | `done` | `acb6298`, `c4ea8e6`, `e8bdcfd` (`tokens.ts`, `primitives.tsx`, `chrome.tsx`) | Body typography floor set to `16dp`, secondary to `14dp`, badges to `12dp`; `allowFontScaling` preserved across all files in `app/src/`; `Header` allows multiline wrapping at `200%` scale. |
| `P1-3` | `partial` | `c4ea8e6` through `acceptanceSuite.test.tsx` (`chrome.tsx`, `controls.tsx`, `DiagnosticWidgets.tsx`, feature screens) | Replaced non-semantic clickable views with `Pressable` carrying `accessibilityRole`, `accessibilityLabel`, and `accessibilityState` (`selected`, `disabled`, `busy`, `expanded`) plus focus rings (`COLORS.focus`). Physical Android TalkBack and live web keyboard walkthrough remain runtime QA items (see Section 4 Tests 6 and 7). |
| `P1-4` | `done` | `7e6bd58` (`LoginScreen.tsx`, `SignUpScreen.tsx`, `ForgotPasswordScreen.tsx`, `FormField.tsx`) | Controlled React state retains typed input values across password-visibility toggles and EN/FIL language re-renders; verified in Test 9 of `acceptanceSuite.test.tsx`. |
| `P1-5` | `done` | `c4ea8e6`, `7e6bd58` (`chrome.tsx`, `controls.tsx`, `FormField.tsx`, `acceptanceSuite.test.tsx`) | Zero `Alert.alert` or `window.alert` calls remain in `app/src/`; replaced with inline field errors, `ErrorSummary`, `Toast` live-region announcements, undo `Snackbar`, and modal `Dialog` for destructive deletes only. |
| `P1-6` | `done` | `c4ea8e6`, `7e6bd58` (`RainfallChartWithTable` in `DiagnosticWidgets.tsx`, `ClimateScreen.tsx`) | Added mm y-axis, color+shape legend, tap-to-inspect bar values, 48dp `"View as table"` toggle, and `"Sample"` badge on illustrative climate normals. |
| `P1-7` | `done` | `189aaa7`, `7e6bd58` (`strings.ts`, `chrome.tsx`, `CameraCapture.tsx`) | Moved all accessibility labels (including `Header` back button `t.goBack`, camera shutter/retake/flash, and nav tabs) into the unified bilingual dictionary. |
| `P1-8` | `done` | `189aaa7`, `9a3631c`, `7e6bd58`, `791b028` (`strings.ts`, `en.json`, `fil.json`, `WelcomeScreen.tsx`, `HistoryScreen.tsx`, `useHistoryFilters.ts`) | Achieved full EN/FIL key parity (`strings.ts` reviewed against `en.json`/`fil.json`), eliminated em-dashes and parenthetical code-switching, localized months/crop filters, and gated `WelcomeScreen` to first run. Note: `STRING_REVIEW_STATUS` preserves `"reviewed": false` flags awaiting native Filipino agriculturist review. |
| `P1-9` | `done` | `7e6bd58`, `791b028` (`AppNavigator.tsx`, `tabs.tsx`, `RecordsScreen.tsx`, `chrome.tsx`) | Consolidated bottom navigation into 5 destinations (`Home`, `Records`, `Scan`, `Assistant`, `Account`), with `RecordsScreen` segmenting `Scan History` and `Monitoring`, Climate/Encyclopedia accessible from `Home`, Location from `Account`/`Climate`, and consistent `Header` back navigation. |
| `P1-10` | `done` | `7e6bd58` (`LoginScreen.tsx`, `SignUpScreen.tsx`, `ForgotPasswordScreen.tsx`, `EmailConfirmationScreen.tsx`) | Kept thesis-scoped auth flows accessible without role selection (`Farmer`/`Agriculturist` removed), with non-enumerating password reset wording (`"If an account exists..."`), inline errors, and `ErrorSummary`. |
| `P1-11` | `done` | `189aaa7`, `7e6bd58` (`strings.ts`, `ModelStatusView.tsx`, `PrivacyScreen.tsx`) | Replaced internal technical jargon across UI strings and moved pipeline explanation to plain-language About screen. |
| `P1-12` | `done` | `7e6bd58`, `791b028` (`TrashScreen.tsx`, `HistoryScreen.tsx`, `purgeTrash.ts`, `purgeScanTrash.ts`, `MonitoringListScreen.tsx`) | Implemented shared 15-day Trash supporting both deleted scans and deleted chat conversations with destructive `Dialog` confirmation and restore/permanent-delete actions. |
| `P1-13` | `done` | `a99b02c` (`cropMatrix.ts`) | Created single typed configuration (`SUPPORTED_CROPS`, `CROP_DISEASE_MATRIX`, `DISEASE_METADATA`, `FRUIT_CONFIDENCE_THRESHOLD = 0.85`, `getTemplateForClass`, `isValidClassForCrop`) driving UI and data contracts. |

### P2: Visual & Performance Polish

| ID | Status | Commits / Files | Reason / Notes |
|---|---|---|---|
| `P2-1` | `done` | `c4ea8e6`, `7e6bd58` (`CropIllustration`, `Icon.tsx`, `WelcomeScreen.tsx`, `HistoryScreen.tsx`) | Replaced emoji icons (such as melon-for-papaya / orange on welcome) with consistent `Icon` primitives and `CropIllustration` components across supported crops (`banana`, `mango`, `papaya`). |
| `P2-2` | `done` | `acb6298` (`app/src/ui/fontAssets.ts`, `app/src/ui/reloadFonts.ts`, `app/App.tsx`) | Uses bundled `expo-font` local font assets (`fontAssets` / `verifyLocalFonts` / `reloadLocalFonts`) with zero CDN font fetches, compatible with COEP. |
| `P2-3` | `done` | `acb6298`, `c4ea8e6` (`tokens.ts`, `chrome.tsx`, `controls.tsx`) | Zero blur overlays; crisp surface cards (`COLORS.surface`, `COLORS.border`, light elevation) suited to low-end Android phones. |
| `P2-4` | `done` | `c4ea8e6` (`Header` in `chrome.tsx`) | Standardized 56dp `minHeight` `Header` with localized back button, title, optional subtitle, and single right action, replacing oversized ~90px hero blocks. |
| `P2-5` | `done` | `fea28af`, `5a1deee` (`CameraCapture.tsx`) | Moved distance/lighting/blur guidance outside the center crop frame; added dedicated permission-denied, camera-unavailable, and gallery fallback states. |
| `P2-6` | `done` | `acb6298`, `3549bd3` (`DiagnosticWidgets.tsx`, `ResultScreen.tsx`) | Standardized single percentage formatting (`%`) and renders the `mild`/`moderate`/`severe` legend (`<15%`, `15-40%`, `>40%`) directly without displaying `"Insufficient data to verify thresholds"` (per User Decision #7 and `sharedComponents.test.tsx`). |
| `P2-7` | `done` | `7e6bd58`, `791b028` (`ClimateScreen.tsx`, `LocationPickerScreen.tsx`, `VarietyInfoScreen.tsx`) | Added `"Updated"` cached timestamp on `ClimateScreen`, municipality selector in `LocationPickerScreen.tsx`, and `"Sample"` badges on unverified `VarietyInfoScreen` threshold values. |
| `P2-8` | `done` | All UI tasks (`acb6298` - `HEAD`) | Zero prototype chrome (phone bezel, fake status bar, screen dropdown, or spec side panel) ported into `app/`. |
| `P2-9` | `done` | `c4ea8e6` (`AppViewport.tsx`, `app/App.tsx`) | `AppViewport` constrains desktop web renders to a readable mobile-width column centered on large screens without breaking Android layout. |

---

## 3. Thesis Figures Requiring Screenshot Recapture (`4.2.1` - `4.2.12`)

Per Spec Section 9, the following thesis figures are now visually or structurally superseded and must be recaptured after running the redesigned app:

| Thesis Figure | Screen / Flow | Reason Recapture Is Required |
|---|---|---|
| `4.2.1` | Home (`HomeScreen`) | Redesigned with scan-first primary action, updated 5-tab `BottomNav` (`Home`, `Records`, `Scan`, `Assistant`, `Account`), removed `Select Crop` step and orange icon, real recent scan cards, and climate/encyclopedia entry cards. |
| `4.2.2` | Camera (`CameraCapture`) | Rebuilt with distance gating (`too-close`/`too-far`/`optimal`), guidance outside frame, permission/no-camera states, and localized accessible controls. |
| `4.2.3` | Capture Result / No-Model (`CaptureResultScreen`) | Eliminates fabricated `96% Match`, `Carabao` variety, `14.17` geo-tag, `SCAN-2026-0043`, and `[Demo Test]`; adds honest no-model disclosure, `FruitChip` ("Not right? Change"), and explicit `Save photo` vs. `Discard`. |
| `4.2.4` | Result Screen (`ResultScreen`) | Replaces legacy mock result with single-screen 3-template diagnosis support (`disease`, `awareness`, `healthy`), Grad-CAM `HeatmapOverlay` toggle, `mild`/`moderate`/`severe` legend, chemical safety notice, and offline spray-timing fallback. |
| `4.2.5` | Monitoring List (`RecordsScreen` -> `MonitoringListScreen`) | Now reached via the `Records` tab `Monitoring` segment with per-session derived progress and real empty/session states (no hardcoded `MON-042`/`MON-038`). |
| `4.2.6` | Monitoring Checkpoint (`MonitoringScreen`) | Rebuilt as baseline-vs-latest photo comparison with Day 1 / Day 5 / Day 10 slots, derived `improving`/`worsening`/`stable` trend, and optional manual observation field. |
| `4.2.7` | Scan History (`RecordsScreen` -> `HistoryScreen`) | Reached via the `Records` tab `Scan History` segment with working EN/FIL crop filter chips, search bar, `CropIllustration` thumbnails, and destructive-delete confirmation into 15-day Trash. |
| `4.2.8` | Climate (`ClimateScreen`) | Adds `"Updated"` cached timestamp, `RainfallChartWithTable` (y-axis, legend, tap-to-inspect, `"View as table"` toggle), `"Sample"` badge on unverified normals, and `Location` navigation. |
| `4.2.9` | Crop Encyclopedia (`VarietyInfoScreen`) | Removes out-of-scope variety classification content (banana/mango/papaya profiles only) and adds `"Sample"` verification badges on climate thresholds. |
| `4.2.10` | Agro-Assistant (`ChatScreen`) | Adds explicit mode indicator (`Online: AI-generated from the knowledge base` vs. `Offline: stored remedies`), PII warning, conversation drawer/trash link, and >= 48dp accessible send/action targets. |
| `4.2.11` | Account & Settings (`AccountScreen` / `PrivacyScreen` / `ModelStatusView`) | Consolidates language selector, adds plain-language `PrivacyScreen`, moves model pipeline explanation to plain-language About (`ModelStatusView`), and adds Trash access. |
| `4.2.12` | Trash (`TrashScreen`) | Unified 15-day Trash managing both deleted scan records and deleted chat conversations with restore and permanent delete dialogs. |

*(New screens added without prior thesis figures: `UnsupportedFruitScreen`, `MonitoringScreen` detail view, `LocationPickerScreen`, and updated auth flow screens `LoginScreen` / `SignUpScreen` / `ForgotPasswordScreen` / `EmailConfirmationScreen`.)*

---

## 4. Acceptance Tests (Spec Section 10, Tests `1` - `14`)

### Post-Edit Monorepo Verification Command Results
Executed after final edits (`npm run typecheck` followed by `npm test`):
- `npm run typecheck` (`app` `tsc --noEmit` + `api` `tsc --noEmit`): **PASS** (exit code `0`)
- `npm run test:scripts`:
  - `node --test scripts/*.test.mjs`: **273 passed, 0 failed, 0 skipped** (`273` total)
  - `node --test scripts/baseline/*.test.mjs`: **13 passed, 0 failed, 0 skipped** (`13` total)
- `npm run test:app` (Jest): **117 suites passed, 2 suites skipped** (`119` total); **1102 tests passed, 5 tests skipped** (`1107` total), including `src/__tests__/acceptanceSuite.test.tsx` (**14 passed, 0 failed**). The 2 skipped suites are `openMeteo.live.test.ts` and `geocoding.live.test.ts`, gated on live network env vars `RUN_LIVE_CLIMATE=1` and `RUN_LIVE_GEO=1`.
- `npm run test:api` (Vitest): **11 test files passed**, **167 tests passed** (`0` failed, `0` skipped).

### Section 10 Test-by-Test Coverage Matrix

| Test # | Spec Name | Coverage Status | Observed Result / Gap Disclosure |
|---|---|---|---|
| `1` | No-model test | `Automated (PASS)` | `acceptanceSuite.test.tsx` verifies zero `96%`, `Carabao`, `SCAN-2026-0043`, `14.17`, or `[Demo Test]` on `CaptureResultScreen` and `ResultScreen`, and verifies `0` DB rows on capture/discard and `1` DB row only on `Save photo`. |
| `2` | Matrix test | `Automated (PASS)` | `acceptanceSuite.test.tsx` + `cropMatrix.test.ts` verify all 7 Table 3.3.6 classes across `mango` (5), `banana` (3), and `papaya` (4), `awareness` template omitting severity/treatment, `healthy` template, and invalid crop/disease pairs rejected. |
| `3` | Unsupported-fruit test | `Automated (PASS)` | `acceptanceSuite.test.tsx` + `useCaptureRoute.test.tsx` verify `< 0.85` confidence and unsupported crops route to `UnsupportedFruitScreen` exposing only `banana`/`mango`/`papaya`, plus shutter disabled when `distanceStatus` is `too-close` or `too-far`. |
| `4` | Contrast test | `Automated (PASS)` | `acceptanceSuite.test.tsx` + `tokensAndContrast.test.ts` verify WCAG AA ratios via `contrastRatio()`: text pairs `>= 4.5:1`, large/UI/focus (`COLORS.focus` `#0284c7`, `COLORS.borderStrong`) `>= 3.0:1`, and all rendered `Badge` variants avoid white-on-pale text. |
| `5` | Target size test | `Automated (PASS)` | `acceptanceSuite.test.tsx` verifies `minHeight >= 48` / `minWidth >= 48` (or `>= 48` icon dimensions) across `Button`, `IconButton`, `FruitChip`, `SegmentedControl`, `BottomNav`, `ChatScreen` send button, `HistoryScreen` filter pills, and `UnsupportedFruitScreen`. |
| `6` | Screen reader test | `Partial (Manual QA Required)` | `acceptanceSuite.test.tsx` verifies programmatic `accessibilityRole` (`header`, `button`, `tab`, `alert`, `search`, `switch`), `accessibilityLabel`, `accessibilityState`, non-color `Icon + color + text` indicators, and zero `Alert.alert`/`window.alert` calls. Live physical Android TalkBack and browser screen-reader traversal remain manual runtime QA. |
| `7` | Keyboard test (web) | `Partial (Manual QA Required)` | `acceptanceSuite.test.tsx` verifies `onFocus`/`onBlur` handlers apply and clear `COLORS.focus` border tokens across interactive controls (`Button`, `IconButton`, `SegmentedControl`, `Toggle`, `FormField`, `FruitChip`, `Tabs`). End-to-end keyboard tab order on built `app/dist` in Chromium requires runtime QA (Playwright not installed per dependency rule). |
| `8` | Language test | `Automated (PASS)` | `acceptanceSuite.test.tsx` + `i18nCoverage.test.ts` verify full EN/FIL key parity, zero em-dashes, zero parenthetical English in FIL, localized `Header` back label (`t.goBack`), and working EN/FIL `HistoryScreen` crop filters. |
| `9` | Input retention test | `Automated (PASS)` | `acceptanceSuite.test.tsx` verifies controlled typed values survive password-visibility toggles and EN/FIL language re-renders across `LoginScreen`, `SignUpScreen` (verifying no role picker), `ForgotPasswordScreen` (verifying non-enumerating text), and `EmailConfirmationScreen`. |
| `10` | Offline test | `Partial (Automated Offline UI/DB; Live Network Skipped)` | `acceptanceSuite.test.tsx` verifies offline `ChatScreen` mode badge, `ClimateScreen` `"Updated"` cached timestamp, `ResultScreen` `"needs internet"` spray-timing notice, and offline local SQLite save. Live network tests `openMeteo.live.test.ts` and `geocoding.live.test.ts` skipped without env flags. |
| `11` | Font scale test | `Automated (PASS)` | `acceptanceSuite.test.tsx` scans all `app/src/` source files confirming zero `allowFontScaling={false}`, verifies `16dp`/`14dp`/`12dp` floors, and renders `Header`, full-width `Button`, and `SeverityBadge` without single-line `numberOfLines={1}` clipping. |
| `12` | Viewport test (`360dp`) | `Partial (Automated Render; Visual Check Pending)` | `acceptanceSuite.test.tsx` renders `AppViewport`, `RecordsScreen` (toggling History/Monitoring), `TrashScreen`, `VarietyInfoScreen`, `PrivacyScreen` + `ModelStatusView` (verifying zero developer jargon), `HomeScreen`, `MonitoringListScreen`, and `MonitoringScreen` inside `width: 360`. Visual overflow check on a real 360dp browser/device viewport remains manual QA. |
| `13` | Regression test | `Automated (PASS)` | Full monorepo `npm run typecheck` and `npm test` (`scripts`, `app` Jest, `api` Vitest) pass after final edits; `vercel.json` retains `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` untouched; web SQLite driver & patch files untouched. |
| `14` | Performance test | `Not Run (Manual Profiling Required)` | Bundle size and cold-start timing on a throttled mobile profile were not measured in this offline Jest/Vitest environment. |

---

## 5. Appendix A: Thesis Inconsistencies Report

Per Spec Appendix A, these contradictions in the thesis manuscript sit outside UI scope and are reported here unchanged for the thesis author to resolve before defense:

1. **Dataset size:** Chapter 1 states at least 5,000 images; Chapter 4 states at least 3,000 images.
2. **Respondents:** Sections 1.7, 3.1, 3.10, and 4.1 state 25 farmers and 25 agriculturists; Sections 1.2, 3.5.2, 3.5.3, 4.5, and 4.5.1 state 35 farmers and 15 agriculturists.
3. **Rating scale:** Section 3.10 defines a four-point scale (`3.26` to `4.00` = Very Good); Section 4.5.4 shows a five-point agreement scale.
4. **Foliage scope:** Synthesis Section 2.5 says PrutasAI detects "fruit and foliage"; Chapters 1, 3, and 4 state fruit only.
5. **Offline detection status:** Sections 1, 3.7, and 4.3 state on-device offline detection works, whereas Figure 4.2.3 states model weights are not installed in the prototype.
6. **Evaluation platform:** Chapter 4 describes both React Native for Android and a Vercel-hosted web build; clarify which build the evaluation used.
7. **Image source wording:** Section 3.5.2 writes in future tense that official requests to BPI and UPLB "will be submitted", whereas other sections state the images were supplied.
8. **Crop selection flow:** Thesis Sections 3.4 and 3.8 describe user crop selection followed by verification, whereas user instruction `C1` establishes automatic fruit detection. Update the thesis flowchart and prose to match.

---

## 6. Remaining Open Items & Minor Notes

- **ML Model Weights & Threshold Sources:** Awaiting trained `.tflite` model weights (`manifest.json`), formal citation of lesion severity thresholds (`15%` / `40%`), and agriculturist review of `STRING_REVIEW_STATUS` entries marked `reviewed: false` (`app/src/ui/i18n/strings.ts`).
- **Crop Encyclopedia Climate Thresholds:** `GENERAL_CROP_PROFILES` in `app/src/features/varietyInfo/VarietyInfoScreen.tsx` carry visible `"Sample"` badges until verified agronomic citations are supplied.
- **Technical Cleanup Notes (documented in `.superpowers/sdd/2026-11-14-prutasai-uiux-redesign/progress.md` and `final-fix-report.md`):**
  - `ConversationSidebar`, `ResetPasswordScreen`, `LanguagePickScreen`, `ConsentScreen`, `Chip`/`Segmented`/`NoticeBar`, `PrivacyScreen` (5th Gemini/offline-vs-internet card), localized in-scope `ChatScreen` suggestions, `ResultScreen` unverified remedy fallback, and `Langib` naming were updated in the final verification fix pass.
  - Internal JSDoc comments in `app/src/core/ml/registry.ts` and `SEVERITY_TOKENS` hex literal duplication in `app/src/ui/tokens.ts` remain non-user-facing code cleanup candidates.
  - `app/src/core/chat/answer.ts` and `intent.ts` still recognize variety keywords internally if queried directly in chat, though variety identification is removed from all scan, result, and encyclopedia UI surfaces.

---

## 7. Restored `f29cb2a` Visual System & Preserved Feature Alignment

- **Restored Visual Design System (`f29cb2a`):**
  - Restored `GreenTopCell` botanical gradient header (`#0f2d1b` / `#154d2e` / `#1e663b`), `FrostedCard` elevated glass surfaces with semantic accent borders, `BtnForestFull`, `BtnOrangeFull`, `BtnOutline`, `BtnSubtle`, and `StatusBadge` primitives (`app/src/ui/components/prototype/`).
  - Restored the 5-weight `PlusJakartaSans` static typography scale (`Regular`, `Medium`, `SemiBold`, `Bold`, `ExtraBold` in `app/src/ui/fontAssets.ts` and `app/src/ui/theme.ts`).
  - Replaced all UI and crop emojis with monochrome `#154d2e` line-art vectors (`CropCircleAvatar` / `CropVectorArt` for `mango`, `banana`, `papaya`, and `unknown` fallback; `Icon` line-art for camera flash on/off, gallery, and flip/rotate controls). Zero emojis remain across `app/src/ui/`, `app/src/features/`, and `app/src/navigation/`.
  - Enforced `textAlign: 'justify'` across non-centered header subtitles, body disclosures, notices, chat bubbles/citations, `PrivacyScreen` cards, `ModelStatusView` stages, `VarietyInfoScreen` profiles, and `Dialog` body copy.
- **Restored Navigation Topology:**
  - Restored the 4+1 bottom navigation bar (`Home`, `Monitoring`, `Scan` FAB, `Chat`/`Assistant`, `Account`) alongside the dedicated `{ name: 'history' }` route reachable from `HomeScreen` (`View all`) and `MonitoringListScreen` (`History`).
- **Verified Preserved Functional Features:**
  - Honest no-model disclosure and explicit `Save scan` / `Discard` lifecycle (`0` DB rows on discard, `1` DB row on save; zero fabricated `96%`, `Carabao`, `SCAN-2026-0043`, `14.17`, or `[Demo Test]`).
  - Thesis Table 3.3.6 3-crop (`banana`, `mango`, `papaya` — zero varieties) and 7-disease matrix with `disease` (Grad-CAM toggle + offline spray-timing notice), `awareness` (no severity/treatment), and `healthy` result templates, plus `0.85` unsupported-fruit threshold and `too-close`/`too-far` shutter gating.
  - Real account-scoped Monitoring lifecycle (`{ crop, label }` baseline creation, timestamp-derived `1/3` progress, baseline vs. Day 5/10 comparison, Day 10 cycle restart, and in-app delete `Dialog`), shared 15-day scan + chat `TrashScreen` (Restore, Delete Forever `Dialog`, History undo `Snackbar`, and account-scoped `purgeTrash`), `ClimateScreen` `"Updated"` timestamp + searchable `LocationPickerScreen` + `RainfallChartWithTable` (`"View as table"`), and `ChatScreen` mode badge / PII warning / safety banner / grounded citations, `AccountScreen` `aiAssistant` toggle, 5-card `PrivacyScreen`, plain-language `ModelStatusView`, controlled auth inputs, and 100% EN/FIL parity.
- **Post-Restoration Verification (`npm run typecheck && npm test`):**
  - `npm run typecheck` (`app` + `api`): PASS (exit code `0`).
  - `npm run test:scripts`: `273/273` (`scripts/*.test.mjs`) + `13/13` (`scripts/baseline/*.test.mjs`) PASS.
  - `npm run test:app` (Jest): `117` suites passed, `2` env-gated live suites skipped (`119` total); `1113` tests passed, `5` skipped (`1118` total), including `acceptanceSuite.test.tsx` (`18/18` passed).
  - `npm run test:api` (Vitest): `11/11` files, `167/167` tests PASS.
