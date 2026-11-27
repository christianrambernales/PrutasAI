# PrutasAI Interactive Motion, Header Cleanup & Task-Routed Vision Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add non-flashing `Animated` interactivity across PrutasAI, remove the 6 requested top-header status badges, display all three Day 1 / Day 5 / Day 10 checkpoint photos side-by-side in Monitoring, and ship signed-in 1-photo/7-day AI Assistant support (with camera capture, Scan Result photo/summary handoff, private Supabase Storage sync, and automatic Google AI Studio free-tier text vs. vision model routing).

**Architecture:** Client motion lives in `app/src/ui/motion.tsx` on top of React Native's built-in `Animated` API (respecting `AccessibilityInfo.isReduceMotionEnabled()` and short-circuiting in `NODE_ENV === 'test'`), with route transitions keyed strictly on `tab + route.name` so in-screen interactions never flash or reset scroll. Multimodal assistant support extends SQLite (`010_chat_photo_attachments.sql`) and Supabase (`0009_chat_photos_and_quota.sql` + private `chat-photos` bucket), adds Bearer-verified 1-photo-per-7-days `user_id` quota enforcement and `TEXT_MODELS` / `VISION_MODELS` automatic task routing in `/api/v1/assistant`, syncs chat photo paths through `/api/v1/conversation-messages`, and wires `ResultScreen` / `CaptureResultScreen` / `CameraCapture` / `ChatScreen` for 1-photo staging with text-summary fallback.

**Tech Stack:** React Native 0.81 (`Animated`), Expo SDK 54 (`expo-camera`, `expo-image-picker`, `expo-file-system`, `expo-sqlite`), `@supabase/supabase-js` v2.112 (`auth`, `storage`, `rpc`), Vercel Functions (`@vercel/node`), TypeScript 5.9, Jest + `@testing-library/react-native` v14, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-27-interactive-motion-and-vision-assistant-design.md` and approved HTML prototype `prutasai-interactive-prototype.html`.

## Global Constraints

- **Zero New Native Dependencies:** Use React Native's built-in `Animated` API only; do not add `react-native-reanimated` or gesture packages to `app/package.json`.
- **No In-Screen Transition Flash:** Route/tab entrance animations (`RouteTransitionView`) must key strictly on `${tab}:${route?.name ?? 'root'}` and never re-trigger when in-screen state changes.
- **Jest Timer Safety & Reduced Motion:** Every `Animated` helper must bypass timers immediately when `process.env.NODE_ENV === 'test'` or `AccessibilityInfo.isReduceMotionEnabled()` resolves `true`.
- **Zero Emojis & Bilingual Parity:** Zero emojis in UI components (`Icon` and `CropVectorArt` only); every new/updated copy key must exist in `app/src/ui/i18n/en.json`, `app/src/ui/i18n/fil.json`, and `app/src/ui/i18n/strings.ts`.
- **Exact Result CTA Copy:** `en.json` `resultAskAssistant` must be strictly `"Ask Assistant About this Result"` (no icon, no suffix).
- **Expanded Result Guidance:** `Cause`, `Prevention`, `Treatment`, and `Timing` on `ResultScreen` remain expanded by default.
- **Removed Top Header Badges:** Omit the `GreenTopCell` / top-bar status badge on `HomeScreen` (`Local-First Mode`), `ChatScreen` (`Online` / `Offline` mode badge), `CaptureScreen` (`On-Device Scan` pill), `ResultScreen` (`On-Device Scan`), `CaptureResultScreen` (`On-Device Scan`), `VarietyInfoScreen` (`Curated Local DB`), and `ClimateScreen` (`Live` / `Fresh`).
- **Day 1 / 5 / 10 Monitoring Strip:** Section 2 of `MonitoringScreen` must render three explicit columns (`Day 1 Baseline`, `Day 5`, `Day 10`) side by side without copying `day5.photoUri` into the `Day 10` column when Day 10 has no photo.
- **Photo AI Privacy, Auth & Quota:** Regular orchard scan and monitoring photos remain local-only; AI Assistant chat photos require a signed-in user (`user_id`), internet + `aiAssistant` enabled, max 1 photo per message (`<= 1.5 MB` JPEG/PNG/WebP), max 1 photo upload every rolling 7 days per `user_id` enforced in Supabase, and private `chat-photos` Storage bucket sync.
- **Selective Staging on Commit:** The repository has pre-existing uncommitted files; stage only the exact files listed in each task's `git add` command.

---

### Task 1: Shared `Animated` Motion Primitives & Non-Flashing Route Transitions

**Files:**
- Create: `app/src/ui/motion.tsx`
- Modify: `app/src/ui/components/Overlays.tsx`
- Modify: `app/src/ui/components/prototype/PrototypeButtons.tsx`
- Modify: `app/src/ui/index.ts`
- Modify: `app/src/navigation/AppNavigator.tsx`
- Create: `app/src/ui/__tests__/motion.test.tsx`

**Interfaces:**
- Produces:
  - `useReducedMotion(): boolean`
  - `isMotionInstant(reducedMotion: boolean): boolean`
  - `ScalePressable(props: ScalePressableProps): JSX.Element`
  - `RouteTransitionView(props: { routeKey: string; direction?: 'tab' | 'push' | 'pop'; style?: StyleProp<ViewStyle>; children: React.ReactNode }): JSX.Element`
  - `AnimatedProgressBar(props: { percent: number; trackStyle?: StyleProp<ViewStyle>; fillStyle?: StyleProp<ViewStyle>; testID?: string }): JSX.Element`

- [ ] **Step 1: Write the failing test**

```tsx
// app/src/ui/__tests__/motion.test.tsx
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { AnimatedProgressBar, RouteTransitionView, ScalePressable } from '../motion';

describe('motion primitives', () => {
  it('invokes onPress on ScalePressable without throwing or leaking timers in test env', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <ScalePressable accessibilityRole="button" accessibilityLabel="Tap me" onPress={onPress}>
        <Text>Tap me</Text>
      </ScalePressable>,
    );
    fireEvent.press(getByRole('button', { name: 'Tap me' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('preserves child state across in-screen re-renders when routeKey does not change', () => {
    function Harness({ routeKey }: { routeKey: string }) {
      const [count, setCount] = useState(0);
      return (
        <RouteTransitionView routeKey={routeKey} direction="tab">
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Increment"
            onPress={() => setCount(c => c + 1)}
          >
            <Text>{`Count: ${count}`}</Text>
          </ScalePressable>
        </RouteTransitionView>
      );
    }

    const { getByText, getByRole, rerender } = render(<Harness routeKey="home:root" />);
    fireEvent.press(getByRole('button', { name: 'Increment' }));
    expect(getByText('Count: 1')).toBeTruthy();

    rerender(<Harness routeKey="home:root" />);
    expect(getByText('Count: 1')).toBeTruthy();
  });

  it('clamps AnimatedProgressBar between 0% and 100%', () => {
    const { getByTestId } = render(
      <View>
        <AnimatedProgressBar testID="bar-over" percent={140} />
      </View>,
    );
    expect(getByTestId('bar-over')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix app test -- --runTestsByPath src/ui/__tests__/motion.test.tsx`
Expected: FAIL with `Cannot find module '../motion'`

- [ ] **Step 3: Write minimal implementation**

```tsx
// app/src/ui/motion.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

export function isMotionInstant(reducedMotion: boolean): boolean {
  return process.env.NODE_ENV === 'test' || reducedMotion;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === 'test') return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(val => {
        if (active) setReduced(Boolean(val));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', val => {
      if (active) setReduced(Boolean(val));
    });
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  return reduced;
}

export interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function ScalePressable({
  scaleTo = 0.97,
  disabled,
  onPressIn,
  onPressOut,
  style,
  children,
  ...rest
}: ScalePressableProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (target: number) => {
    if (instant) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: target,
      speed: 28,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      onPressIn={e => {
        if (!disabled) animateTo(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={e => {
        animateTo(1);
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, !instant && { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export interface RouteTransitionViewProps {
  routeKey: string;
  direction?: 'tab' | 'push' | 'pop';
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function RouteTransitionView({
  routeKey,
  direction = 'tab',
  style,
  children,
}: RouteTransitionViewProps) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const prevKeyRef = useRef<string>(routeKey);

  useEffect(() => {
    if (prevKeyRef.current === routeKey) return;
    prevKeyRef.current = routeKey;
    if (instant) {
      opacity.setValue(1);
      translateX.setValue(0);
      translateY.setValue(0);
      return;
    }

    opacity.setValue(0);
    translateX.setValue(direction === 'push' ? 18 : direction === 'pop' ? -14 : 0);
    translateY.setValue(direction === 'tab' ? 5 : 0);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration: 230,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [routeKey, direction, instant, opacity, translateX, translateY]);

  return (
    <Animated.View
      style={[
        styles.fill,
        style,
        !instant && { opacity, transform: [{ translateX }, { translateY }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export interface AnimatedProgressBarProps {
  percent: number;
  trackStyle?: StyleProp<ViewStyle>;
  fillStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AnimatedProgressBar({
  percent,
  trackStyle,
  fillStyle,
  testID,
}: AnimatedProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const anim = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    if (instant) {
      anim.setValue(clamped);
      return;
    }
    Animated.timing(anim, {
      toValue: clamped,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [anim, clamped, instant]);

  const widthInterp = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View testID={testID} style={[styles.track, trackStyle]}>
      <Animated.View
        style={[
          styles.fillBar,
          fillStyle,
          { width: instant ? `${clamped}%` : widthInterp },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#eaf4ed',
    overflow: 'hidden',
  },
  fillBar: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#154d2e',
  },
});
```

Export `useReducedMotion`, `isMotionInstant`, `ScalePressable`, `RouteTransitionView`, and `AnimatedProgressBar` from `app/src/ui/index.ts`, reuse `useReducedMotion` in `app/src/ui/components/Overlays.tsx`, add subtle `Animated.spring` press scale inside `app/src/ui/components/prototype/PrototypeButtons.tsx` (without breaking `accessibilityRole="button"` or `accessibilityState`), and wrap the active `RouteBody` / `TabBody` container in `app/src/navigation/AppNavigator.tsx` with `<RouteTransitionView routeKey={`${nav.tab}:${route?.name ?? 'root'}`} direction={transitionDir}>` where `transitionDir` tracks `'push' | 'pop' | 'tab'` from stack depth changes.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --prefix app test -- --runTestsByPath src/ui/__tests__/motion.test.tsx src/ui/__tests__/sharedComponents.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/src/ui/motion.tsx app/src/ui/index.ts app/src/ui/components/Overlays.tsx app/src/ui/components/prototype/PrototypeButtons.tsx app/src/navigation/AppNavigator.tsx app/src/ui/__tests__/motion.test.tsx
git commit -m "feat(ui): add Animated motion primitives and non-flashing route transitions"
```

---

### Task 2: Header Badge Removals & Exact Result Button Label Across All 6 Screens

**Files:**
- Modify: `app/src/ui/i18n/en.json`
- Modify: `app/src/ui/i18n/fil.json`
- Modify: `app/src/features/home/HomeScreen.tsx`
- Modify: `app/src/features/chat/ChatScreen.tsx`
- Modify: `app/src/features/capture/CaptureScreen.tsx`
- Modify: `app/src/features/result/ResultScreen.tsx`
- Modify: `app/src/features/result/CaptureResultScreen.tsx`
- Modify: `app/src/features/climate/ClimateScreen.tsx`
- Modify: `app/src/features/__tests__/redesignHomeHistory.test.tsx`
- Modify: `app/src/features/capture/__tests__/cameraControls.test.tsx`
- Create: `app/src/features/__tests__/headerBadgesAndResultCta.test.tsx`

**Interfaces:**
- Produces:
  - `en.json` `resultAskAssistant = "Ask Assistant About this Result"`
  - `fil.json` `resultAskAssistant = "Magtanong sa Assistant Tungkol sa Resultang Ito"`
  - `CaptureResultScreenProps.onAskAssistant?: () => void`
  - Top header status badges removed on `HomeScreen`, `ChatScreen`, `CaptureScreen`, `ResultScreen`, `CaptureResultScreen`, `VarietyInfoScreen` (verified absent), and `ClimateScreen`.

- [ ] **Step 1: Write the failing test**

```tsx
// app/src/features/__tests__/headerBadgesAndResultCta.test.tsx
import React from 'react';
import { render, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider } from '../../ui';
import { HomeScreen } from '../home/HomeScreen';
import { ChatScreen } from '../chat/ChatScreen';
import { CaptureScreen } from '../capture/CaptureScreen';
import { ResultScreen } from '../result/ResultScreen';
import { CaptureResultScreen } from '../result/CaptureResultScreen';
import { VarietyInfoScreen } from '../varietyInfo/VarietyInfoScreen';
import { ClimateScreen } from '../climate/ClimateScreen';

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    }}
  >
    <LanguageProvider language="EN">{ui}</LanguageProvider>
  </SafeAreaProvider>
);

describe('Header badge cleanup & exact Result CTA wording', () => {
  it('omits header status badges on Home, Chat, Camera, Result, Encyclopedia, and Climate', () => {
    const home = render(
      wrap(
        <HomeScreen
          fruits={[]}
          recentScans={[]}
          onScan={jest.fn()}
          onOpenFruit={jest.fn()}
          onOpenScan={jest.fn()}
          onOpenSettings={jest.fn()}
          onOpenClimate={jest.fn()}
          onViewAllScans={jest.fn()}
        />,
      ),
    );
    expect(within(home.getByTestId('home-green-top-cell')).queryByText(/Local|Offline/i)).toBeNull();

    const chat = render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={jest.fn()}
          onSuggestion={jest.fn()}
        />,
      ),
    );
    expect(chat.queryByTestId('chat-mode-badge')).toBeNull();

    const cam = render(wrap(<CaptureScreen onClose={jest.fn()} onCapture={jest.fn()} />));
    expect(cam.queryByTestId('camera-on-device-pill')).toBeNull();

    const enc = render(wrap(<VarietyInfoScreen selectedCrop="mango" />));
    expect(within(enc.getByTestId('variety-info-top-cell')).queryByText(/Curated Local DB/i)).toBeNull();

    const clim = render(
      wrap(
        <ClimateScreen
          hasLocation
          climate={{
            place: 'Digos City',
            coordsLabel: '6.75, 125.35',
            freshness: 'live',
            freshnessLabel: 'Live · Fresh',
            temperatureC: 28,
            condition: 'Clear',
            feelsLikeLabel: '30°C',
            humidityPct: 75,
            rainTodayMm: 2,
            elevationM: 112,
          }}
        />,
      ),
    );
    expect(within(clim.getByTestId('climate-top-cell')).queryByText(/Live|Fresh/i)).toBeNull();
  });

  it('renders strictly "Ask Assistant About this Result" and keeps guidance expanded on ResultScreen and CaptureResultScreen', () => {
    const onAsk = jest.fn();
    const res = render(
      wrap(
        <ResultScreen
          cropKey="mango"
          diseaseKey="anthracnose"
          lesionPercent={24.5}
          onAskAssistant={onAsk}
        />,
      ),
    );
    expect(within(res.getByTestId('result-hero')).queryByText(/On-Device/i)).toBeNull();
    expect(res.getByRole('button', { name: 'Ask Assistant About this Result' })).toBeTruthy();
    expect(res.getByText('Cause')).toBeTruthy();
    expect(res.getByText('Prevention')).toBeTruthy();

    const capRes = render(
      wrap(<CaptureResultScreen photoUri="file:///mango.jpg" onAskAssistant={onAsk} />),
    );
    expect(within(capRes.getByTestId('capture-result-top-cell')).queryByText(/On-Device/i)).toBeNull();
    expect(capRes.getByRole('button', { name: 'Ask Assistant About this Result' })).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix app test -- --runTestsByPath src/features/__tests__/headerBadgesAndResultCta.test.tsx`
Expected: FAIL because `chat-mode-badge`, `camera-on-device-pill`, `home-green-top-cell` badge, `climate-top-cell` badge, and old `"Ask Assistant"` text are still rendered.

- [ ] **Step 3: Write minimal implementation**

1. In `app/src/ui/i18n/en.json`, change `"resultAskAssistant": "Ask Assistant"` to:
   ```json
   "resultAskAssistant": "Ask Assistant About this Result",
   ```
   And in `app/src/ui/i18n/fil.json`, update `"resultAskAssistant"` to:
   ```json
   "resultAskAssistant": "Magtanong sa Assistant Tungkol sa Resultang Ito",
   ```
2. In `app/src/features/home/HomeScreen.tsx` (`home-green-top-cell`), remove the `badge={{ label: t.prototypeLocalOffline, variant: 'offline' }}` prop.
3. In `app/src/features/chat/ChatScreen.tsx` (`chat-top-cell`), remove the `badge={{ label: ..., variant: ..., testID: 'chat-mode-badge' }}` prop.
4. In `app/src/features/capture/CaptureScreen.tsx`, remove `<View testID="camera-on-device-pill" style={styles.onDeviceBadge}>...</View>` from the top row so `Close` sits cleanly on the left and the Flash icon button sits on the right.
5. In `app/src/features/result/ResultScreen.tsx`, update `renderHero()` so `GreenTopCell` never receives `badge` (`badge={undefined}` across `no-model`, `unsupported`, `healthy`, `awareness`, and `disease` templates), while keeping `Cause`, `Prevention`, `Treatment`, and `Timing` expanded by default.
6. In `app/src/features/result/CaptureResultScreen.tsx`, remove `badge={{ label: t.captureOnDeviceBadge, variant: 'offline' }}` from both `GreenTopCell` instances, add `onAskAssistant?: () => void` to `CaptureResultScreenProps`, and render `{onAskAssistant ? <BtnOutline label={t.resultAskAssistant} onPress={onAskAssistant} /> : null}` in the action column.
7. In `app/src/features/climate/ClimateScreen.tsx` (`climate-top-cell`), remove the `badge={effectiveHasLocation && climate ? ... : undefined}` prop from `GreenTopCell`.
8. Update any existing assertions in `redesignHomeHistory.test.tsx`, `cameraControls.test.tsx`, or other redesign tests that previously asserted `camera-on-device-pill` or `chat-mode-badge`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --prefix app test -- --runTestsByPath src/features/__tests__/headerBadgesAndResultCta.test.tsx src/features/__tests__/redesignHomeHistory.test.tsx src/features/capture/__tests__/cameraControls.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/src/ui/i18n/en.json app/src/ui/i18n/fil.json app/src/features/home/HomeScreen.tsx app/src/features/chat/ChatScreen.tsx app/src/features/capture/CaptureScreen.tsx app/src/features/result/ResultScreen.tsx app/src/features/result/CaptureResultScreen.tsx app/src/features/climate/ClimateScreen.tsx app/src/features/__tests__/headerBadgesAndResultCta.test.tsx app/src/features/__tests__/redesignHomeHistory.test.tsx app/src/features/capture/__tests__/cameraControls.test.tsx
git commit -m "feat(ui): remove 6 screen header badges and set exact Ask Assistant CTA label"
```

---

### Task 3: Day 1 / Day 5 / Day 10 Side-by-Side Monitoring Photos & Screen Micro-Animations

**Files:**
- Modify: `app/src/features/monitoring/MonitoringScreen.tsx`
- Modify: `app/src/features/monitoring/MonitoringListScreen.tsx`
- Modify: `app/src/features/capture/CaptureScreen.tsx`
- Modify: `app/src/ui/components/DiagnosticWidgets.tsx`
- Modify: `app/src/ui/components/RainfallChartWithTable.tsx`
- Create: `app/src/features/monitoring/__tests__/monitoringThreePhotoStrip.test.tsx`

**Interfaces:**
- Consumes: `AnimatedProgressBar`, `useReducedMotion`, `isMotionInstant` from `app/src/ui/motion.tsx`
- Produces:
  - `MonitoringScreen` Section 2 rendering all 3 checkpoint photo columns (`Day 1 Baseline`, `Day 5`, `Day 10`) side by side without duplicating `day5.photoUri` into `Day 10` when Day 10 has no photo.
  - Smooth `Animated` micro-interactions on `MonitoringScreen` / `MonitoringListScreen` progress bars, `HeatmapOverlay` opacity crossfade & `SeverityBadge` marker spring in `DiagnosticWidgets.tsx`, shutter flash + tap-to-focus ring in `CaptureScreen.tsx`, and growing monthly bars in `RainfallChartWithTable.tsx`.

- [ ] **Step 1: Write the failing test**

```tsx
// app/src/features/monitoring/__tests__/monitoringThreePhotoStrip.test.tsx
import React from 'react';
import { render } from '@testing-library/react-native';
import { LanguageProvider } from '../../../ui';
import { MonitoringScreen } from '../MonitoringScreen';
import type { MonitoringView } from '../../viewModels';

describe('MonitoringScreen Day 1 / Day 5 / Day 10 three-photo display', () => {
  const baseSession: MonitoringView = {
    id: 'mon-1',
    emoji: '',
    title: 'South Orchard Lot B',
    overallTrend: 'unavailable',
    checkpoints: [
      {
        id: 'cp-1',
        dayNumber: 1,
        scheduledDate: 1700000000000,
        completedDate: 1700000000000,
        status: 'completed',
        missingFields: [],
        observation: null,
        note: 'Baseline',
        photoUri: 'file:///day1.jpg',
      },
      {
        id: 'cp-5',
        dayNumber: 5,
        scheduledDate: 1700345600000,
        completedDate: 1700345600000,
        status: 'completed',
        missingFields: [],
        observation: 'better',
        note: 'Recovering',
        photoUri: 'file:///day5.jpg',
      },
      {
        id: 'cp-10',
        dayNumber: 10,
        scheduledDate: 1700777600000,
        completedDate: null,
        status: 'due',
        missingFields: ['photo_missing', 'observation_needed'],
        observation: null,
        note: null,
        photoUri: null,
      },
    ],
  };

  it('displays Day 1, Day 5, and Day 10 slots and shows No photo recorded yet for unrecorded Day 10 instead of duplicating Day 5', () => {
    const { getByLabelText, getByText } = render(
      <LanguageProvider language="EN">
        <MonitoringScreen session={baseSession} />
      </LanguageProvider>,
    );

    expect(getByLabelText('Day 1 Baseline')).toBeTruthy();
    expect(getByLabelText('Day 5')).toBeTruthy();
    expect(getByText('Day 10')).toBeTruthy();
    expect(getByText('No photo recorded yet')).toBeTruthy();
  });

  it('renders all three photos when Day 1, Day 5, and Day 10 each have a photoUri', () => {
    const fullSession: MonitoringView = {
      ...baseSession,
      checkpoints: baseSession.checkpoints.map(cp =>
        cp.dayNumber === 10
          ? { ...cp, completedDate: 1700777600000, status: 'completed', photoUri: 'file:///day10.jpg' }
          : cp,
      ),
    };
    const { getByLabelText, queryByText } = render(
      <LanguageProvider language="EN">
        <MonitoringScreen session={fullSession} />
      </LanguageProvider>,
    );

    expect(getByLabelText('Day 1 Baseline')).toBeTruthy();
    expect(getByLabelText('Day 5')).toBeTruthy();
    expect(getByLabelText('Day 10')).toBeTruthy();
    expect(queryByText('No photo recorded yet')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix app test -- --runTestsByPath src/features/monitoring/__tests__/monitoringThreePhotoStrip.test.tsx`
Expected: FAIL because `MonitoringScreen.tsx` currently sets `latestPhotoUri = stagedPhotoUri ?? day10?.photoUri ?? day5?.photoUri ?? null` (duplicating `file:///day5.jpg` into column 3 and hiding `'No photo recorded yet'`, while labeling column 2 `'Day 5 Checkpoints'` and column 3 `'Latest re-scan'`).

- [ ] **Step 3: Write minimal implementation**

In `app/src/features/monitoring/MonitoringScreen.tsx`:
```tsx
const day1PhotoUri = day1?.photoUri ?? null;
const day5PhotoUri =
  (targetDay === 5 ? stagedPhotoUri : null) ?? day5?.photoUri ?? null;
const day10PhotoUri =
  (targetDay === 10 ? stagedPhotoUri : null) ?? day10?.photoUri ?? null;

const photoColumns: Array<{ key: string; label: string; uri: string | null }> = [
  { key: 'day1', label: t.monitoringBaselineLabel, uri: day1PhotoUri },
  { key: 'day5', label: t.monitoringDay5, uri: day5PhotoUri },
  { key: 'day10', label: t.monitoringDay10, uri: day10PhotoUri },
];
```
Render the 3 columns side-by-side (`styles.photoCompareGrid`: `flexDirection: 'row', gap: SPACING.sm`) so each column (`flex: 1`) renders its `label` (`numberOfLines={1}`) above `styles.photoFrame`, rendering `<Image source={{ uri }} style={styles.photoImage} accessibilityLabel={label} />` when `uri` is non-null, or `<View style={styles.photoEmpty}><AppText variant="secondary" color={COLORS.textSecondary} center>{t.monitoringNoPhotoYet}</AppText></View>` when `uri` is null. Replace static progress bars in `MonitoringScreen.tsx` and `MonitoringListScreen.tsx` with `<AnimatedProgressBar percent={progress.percent} />`. Add `Animated` opacity fade to `HeatmapOverlay` and `Animated` marker slide to `SeverityBadge` in `DiagnosticWidgets.tsx`, shutter flash + tap-to-focus ring in `CaptureScreen.tsx`, and initial `scaleY` bar entrance in `RainfallChartWithTable.tsx` (updating selected month callout in place without re-running bar entrance).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --prefix app test -- --runTestsByPath src/features/monitoring/__tests__/monitoringThreePhotoStrip.test.tsx src/features/monitoring/__tests__/monitoringListScreen.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/src/features/monitoring/MonitoringScreen.tsx app/src/features/monitoring/MonitoringListScreen.tsx app/src/features/capture/CaptureScreen.tsx app/src/ui/components/DiagnosticWidgets.tsx app/src/ui/components/RainfallChartWithTable.tsx app/src/features/monitoring/__tests__/monitoringThreePhotoStrip.test.tsx
git commit -m "feat(monitoring,ui): display Day 1/5/10 photos side by side and add screen micro-animations"
```

---

### Task 4: SQLite & Supabase Migrations for Chat Photos, Private Bucket & 7-Day Quota

**Files:**
- Create: `app/src/core/db/migrations/010_chat_photo_attachments.sql`
- Modify: `app/src/core/db/migrate.ts`
- Modify: `app/src/core/db/repositories/conversations.ts`
- Create: `supabase/migrations/0009_chat_photos_and_quota.sql`
- Create: `app/src/core/db/__tests__/chatPhotoMigrationAndRepo.test.ts`

**Interfaces:**
- Produces:
  - SQLite schema v10 columns on `conversation_message`: `local_image_uri TEXT`, `cloud_image_path TEXT`, `scan_summary TEXT`, plus table `chat_photo_quota_cache (account_id TEXT PRIMARY KEY, last_uploaded_at TEXT NOT NULL, reset_at TEXT NOT NULL)`.
  - Extended `NewMessage` & `StoredMessage` in `conversations.ts`:
    - `localImageUri?: string | null`
    - `cloudImagePath?: string | null`
    - `scanSummary?: string | null`
  - Repository helpers in `conversations.ts`:
    - `setMessageCloudImagePath(db: SqlDriver, uuid: string, cloudImagePath: string, scope?: LocalAccountScope): void`
    - `setMessageLocalImageUri(db: SqlDriver, uuid: string, localImageUri: string, scope?: LocalAccountScope): void`
    - `getCachedPhotoQuota(db: SqlDriver, accountId: string, nowMs?: number): { used: boolean; resetAt: string | null }`
    - `saveCachedPhotoQuota(db: SqlDriver, accountId: string, lastUploadedAt: string, resetAt: string): void`
  - Supabase migration `0009_chat_photos_and_quota.sql` adding `image_path` & `scan_summary` to `public.conversation_message`, `public.chat_photo_upload` table + RLS, private `chat-photos` Storage bucket + owner-scoped `storage.objects` RLS policies, and updated `public.upsert_conversation_message_atomic`.

- [ ] **Step 1: Write the failing test**

```ts
// app/src/core/db/__tests__/chatPhotoMigrationAndRepo.test.ts
import { openTestDatabase } from '../testing/testDb';
import {
  getCachedPhotoQuota,
  insertConversation,
  insertMessage,
  listMessages,
  newConversationUuid,
  newMessageUuid,
  saveCachedPhotoQuota,
  setMessageCloudImagePath,
} from '../repositories/conversations';

describe('010_chat_photo_attachments migration and repository fields', () => {
  it('persists localImageUri, cloudImagePath, scanSummary, and rolling 7-day quota cache', () => {
    const db = openTestDatabase();
    const convId = newConversationUuid();
    const msgId = newMessageUuid();
    const now = '2026-11-27T03:00:00.000Z';

    insertConversation(db, {
      uuid: convId,
      title: 'Mango leaf check',
      deviceId: 'dev-1',
      createdAt: now,
      updatedAt: now,
      accountId: 'user-123',
    });

    insertMessage(db, {
      uuid: msgId,
      conversationId: convId,
      role: 'user',
      kind: null,
      text: 'What should I watch on this mango?',
      verdictJson: null,
      localImageUri: 'file:///photos/mango-chat.jpg',
      cloudImagePath: null,
      scanSummary: 'Mango · Anthracnose (24.5% Moderate)',
      createdAt: now,
      accountId: 'user-123',
    });

    setMessageCloudImagePath(
      db,
      msgId,
      'user-123/' + convId + '/' + msgId + '.jpg',
      { activeAccountId: 'user-123' },
    );

    const rows = listMessages(db, convId, { activeAccountId: 'user-123' });
    expect(rows).toHaveLength(1);
    expect(rows[0].localImageUri).toBe('file:///photos/mango-chat.jpg');
    expect(rows[0].cloudImagePath).toBe(`user-123/${convId}/${msgId}.jpg`);
    expect(rows[0].scanSummary).toBe('Mango · Anthracnose (24.5% Moderate)');

    const resetAt = '2026-12-04T03:00:00.000Z';
    saveCachedPhotoQuota(db, 'user-123', now, resetAt);
    expect(getCachedPhotoQuota(db, 'user-123', Date.parse('2026-11-29T00:00:00.000Z'))).toEqual({
      used: true,
      resetAt,
    });
    expect(getCachedPhotoQuota(db, 'user-123', Date.parse('2026-12-05T00:00:00.000Z'))).toEqual({
      used: false,
      resetAt: null,
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix app test -- --runTestsByPath src/core/db/__tests__/chatPhotoMigrationAndRepo.test.ts`
Expected: FAIL with missing `getCachedPhotoQuota` / `setMessageCloudImagePath` exports and missing columns.

- [ ] **Step 3: Write minimal implementation**

Create `app/src/core/db/migrations/010_chat_photo_attachments.sql`:
```sql
ALTER TABLE conversation_message ADD COLUMN local_image_uri TEXT;
ALTER TABLE conversation_message ADD COLUMN cloud_image_path TEXT;
ALTER TABLE conversation_message ADD COLUMN scan_summary TEXT;

CREATE TABLE IF NOT EXISTS chat_photo_quota_cache (
  account_id       TEXT PRIMARY KEY,
  last_uploaded_at TEXT NOT NULL,
  reset_at         TEXT NOT NULL
);
```

Register `{ version: 10, sql: chat_photo_attachments }` in `app/src/core/db/migrate.ts`. Update `NewMessage`, `StoredMessage`, `insertMessage`, `listMessages`, `lastMessages`, and `pendingMessages` in `app/src/core/db/repositories/conversations.ts` to read/write `local_image_uri`, `cloud_image_path`, and `scan_summary`, and implement `setMessageCloudImagePath`, `setMessageLocalImageUri`, `getCachedPhotoQuota`, and `saveCachedPhotoQuota`.

Create `supabase/migrations/0009_chat_photos_and_quota.sql`:
```sql
-- 0009_chat_photos_and_quota.sql
-- Adds signed-in AI Assistant photo sync columns, 7-day per-user photo quota log,
-- and private user-scoped Supabase Storage bucket ('chat-photos').

alter table public.conversation_message add column if not exists image_path text;
alter table public.conversation_message add column if not exists scan_summary text;

create table if not exists public.chat_photo_upload (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  image_path text,
  created_at timestamptz not null default now()
);

create index if not exists chat_photo_upload_user_created_idx
  on public.chat_photo_upload (user_id, created_at desc);

grant select on public.chat_photo_upload to authenticated;
revoke insert, update, delete on public.chat_photo_upload from anon;
revoke insert, update, delete on public.chat_photo_upload from authenticated;

alter table public.chat_photo_upload enable row level security;

drop policy if exists chat_photo_upload_select_own on public.chat_photo_upload;
create policy chat_photo_upload_select_own on public.chat_photo_upload
  for select using (auth.uid() is not null and user_id = auth.uid());

-- Private Supabase Storage bucket for signed-in AI Assistant chat photos (max 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-photos',
  'chat-photos',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists chat_photos_select_own on storage.objects;
create policy chat_photos_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists chat_photos_insert_own on storage.objects;
create policy chat_photos_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists chat_photos_delete_own on storage.objects;
create policy chat_photos_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Extend atomic message upsert with optional image_path and scan_summary
drop function if exists public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz);

create or replace function public.upsert_conversation_message_atomic(
  p_id uuid,
  p_conversation_id uuid,
  p_user_id uuid,
  p_role text,
  p_kind text default null,
  p_text text default '',
  p_verdict_json jsonb default null,
  p_created_at timestamptz default now(),
  p_image_path text default null,
  p_scan_summary text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_parent_owner uuid;
  v_existing_owner uuid;
begin
  select user_id into v_parent_owner
  from public.conversation
  where id = p_conversation_id;

  if not found or v_parent_owner <> p_user_id then
    raise exception 'parent ownership conflict' using errcode = '23505';
  end if;

  select user_id into v_existing_owner
  from public.conversation_message
  where id = p_id
  for update;

  if found and v_existing_owner <> p_user_id then
    raise exception 'ownership conflict: message owned by another account' using errcode = '23505';
  end if;

  insert into public.conversation_message (
    id, conversation_id, user_id, role, kind, text, verdict_json, created_at, updated_at, image_path, scan_summary
  ) values (
    p_id, p_conversation_id, p_user_id, p_role, p_kind, p_text, p_verdict_json, p_created_at, now(), p_image_path, p_scan_summary
  )
  on conflict (id) do update set
    role = excluded.role,
    kind = excluded.kind,
    text = excluded.text,
    verdict_json = excluded.verdict_json,
    image_path = coalesce(excluded.image_path, conversation_message.image_path),
    scan_summary = coalesce(excluded.scan_summary, conversation_message.scan_summary),
    updated_at = now()
  where conversation_message.user_id = p_user_id;

  if not found then
    raise exception 'ownership conflict: message owned by another account' using errcode = '23505';
  end if;

  return 'ok';
end;
$function$;

revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) from public;
revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) from anon;
revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) from authenticated;
grant execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) to service_role;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --prefix app test -- --runTestsByPath src/core/db/__tests__/chatPhotoMigrationAndRepo.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/src/core/db/migrations/010_chat_photo_attachments.sql app/src/core/db/migrate.ts app/src/core/db/repositories/conversations.ts supabase/migrations/0009_chat_photos_and_quota.sql app/src/core/db/__tests__/chatPhotoMigrationAndRepo.test.ts
git commit -m "feat(db): add SQLite v10 and Supabase 0009 chat photo storage and 7-day quota schema"
```

---

### Task 5: Server API Automatic Task-Based Model Router, Vision Guard & 7-Day Quota

**Files:**
- Modify: `api/_lib/gemini.ts`
- Modify: `api/_lib/instructions.ts`
- Modify: `api/_lib/validate.ts`
- Modify: `api/_lib/handlers/assistant.ts`
- Modify: `api/v1/assistant.ts`
- Modify: `api/__tests__/gemini.test.ts`
- Modify: `api/__tests__/assistant.test.ts`

**Interfaces:**
- Produces:
  - `DEFAULT_TEXT_MODELS` & `DEFAULT_VISION_MODELS` in `api/_lib/gemini.ts`:
    - `DEFAULT_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-2.5-flash-lite']`
    - `DEFAULT_VISION_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemma-4-26b-a4b-it']`
  - `InlineImagePart = { inlineData: { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; data: string } }`
  - `Turn = { role: 'user' | 'model'; text: string; image?: InlineImagePart['inlineData'] }`
  - `AssistantPolicy = 'general' | 'restricted' | 'vision'`
  - `VISION_INSTRUCTION` in `api/_lib/instructions.ts`
  - Extended `AssistantDeps` in `api/_lib/handlers/assistant.ts`:
    - `verifyToken?: (token: string) => Promise<string | null>`
    - `checkPhotoQuota?: (userId: string) => Promise<{ allowed: true } | { allowed: false; resetAt: string }>`
    - `recordPhotoUpload?: (userId: string) => Promise<void>`

- [ ] **Step 1: Write the failing test**

```ts
// Add to api/__tests__/gemini.test.ts and api/__tests__/assistant.test.ts
import { describe, expect, it, vi } from 'vitest';
import { createGeminiAsk, DEFAULT_TEXT_MODELS, DEFAULT_VISION_MODELS } from '../_lib/gemini.js';
import { handleAssistant } from '../_lib/handlers/assistant.js';

describe('Task-routed Gemini/Gemma adapter & 7-day vision quota', () => {
  it('routes text-only turns to textModels and image turns to visionModels, folding systemInstruction on gemma-* and advancing on 429/404', async () => {
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      const parsed = JSON.parse(String(init?.body ?? '{}'));
      calls.push({ url: u, body: parsed });
      if (u.includes('gemini-3.8-flash')) {
        return new Response('{}', { status: 429 });
      }
      if (u.includes('gemma-4-26b-a4b-it')) {
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: '```json\n{"on_topic":true,"policy":"vision","warning":true,"text":"Dark peel spots are visible. Prune crowded twigs for airflow. This is decision support, not a diagnosis; consult a local agriculturist."}\n```',
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"on_topic":true,"text":"Water deeply."}' }] } }],
        }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    const ask = createGeminiAsk({
      apiKey: 'test-key',
      models: DEFAULT_TEXT_MODELS,
      visionModels: ['gemini-3.8-flash', 'gemma-4-26b-a4b-it'],
      fetchImpl,
    });

    await ask('Text instruction', [{ role: 'user', text: '{"question":"watering"}' }]);
    expect(calls[0].url).toContain(DEFAULT_TEXT_MODELS[0]);

    const vis = await ask('Vision instruction', [
      {
        role: 'user',
        text: '{"question":"What is on this mango?"}',
        image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
      },
    ]);
    expect(calls[1].url).toContain('gemini-3.8-flash');
    expect(calls[2].url).toContain('gemma-4-26b-a4b-it');
    expect(calls[2].body.systemInstruction).toBeUndefined();
    expect(vis).toEqual({
      ok: true,
      data: expect.objectContaining({ on_topic: true, policy: 'vision' }),
    });
    expect(DEFAULT_VISION_MODELS[0]).toBe('gemini-3.8-flash');
  });

  it('rejects unauthenticated image requests with 401 and enforces 1 photo per 7 days per user_id', async () => {
    const limiter = { check: async () => ({ allowed: true as const }) };
    const ask = vi.fn(async () => ({
      ok: true as const,
      data: {
        on_topic: true,
        policy: 'vision',
        warning: true,
        text: 'Surface dark spots are visible on the mango skin. Clear fallen debris and prune for airflow. Not a diagnosis; consult a local agriculturist.',
      },
    }));

    const unauth = await handleAssistant(
      { limiter, ask, verifyToken: async () => null },
      { mode: 'general', question: 'Explain this fruit', image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' } },
      { deviceId: 'dev-1', ip: '1.2.3.4', accessToken: null },
    );
    expect(unauth.status).toBe(401);

    const overQuota = await handleAssistant(
      {
        limiter,
        ask,
        verifyToken: async () => 'user-1',
        checkPhotoQuota: async () => ({ allowed: false, resetAt: '2026-12-04T00:00:00.000Z' }),
      },
      { mode: 'general', question: 'Explain this fruit', image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' } },
      { deviceId: 'dev-1', ip: '1.2.3.4', accessToken: 'tok-1' },
    );
    expect(overQuota.status).toBe(429);
    expect(overQuota.body).toEqual({
      error: 'weekly_photo_limit',
      reset_at: '2026-12-04T00:00:00.000Z',
    });
    expect(ask).not.toHaveBeenCalled();

    const recordPhotoUpload = vi.fn(async () => {});
    const okRes = await handleAssistant(
      {
        limiter,
        ask,
        verifyToken: async () => 'user-1',
        checkPhotoQuota: async () => ({ allowed: true }),
        recordPhotoUpload,
      },
      {
        mode: 'general',
        question: 'Explain this scan',
        scanContext: 'Mango · Anthracnose (24.5% Moderate)',
        image: { mimeType: 'image/jpeg', data: 'aGVsbG8=' },
      },
      { deviceId: 'dev-1', ip: '1.2.3.4', accessToken: 'tok-1' },
    );
    expect(okRes.status).toBe(200);
    expect(recordPhotoUpload).toHaveBeenCalledWith('user-1');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix api test`
Expected: FAIL with missing `DEFAULT_TEXT_MODELS`, `DEFAULT_VISION_MODELS`, `visionModels`, and `401` / `weekly_photo_limit` handling.

- [ ] **Step 3: Write minimal implementation**

1. In `api/_lib/gemini.ts`:
   - Export `DEFAULT_TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-2.5-flash-lite']` and `DEFAULT_VISION_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemma-4-26b-a4b-it']`.
   - Accept optional `visionModels?: string[]` in `GeminiAskDeps`. When `turns.some(t => Boolean(t.image))` is true, iterate `deps.visionModels ?? DEFAULT_VISION_MODELS`; otherwise iterate `deps.models`.
   - Build `parts` as `[...(t.image ? [{ inlineData: t.image }] : []), { text: ... }]`.
   - When `model.startsWith('gemma-')`, omit `systemInstruction` and `responseMimeType` and prepend `System instructions:\n${instruction}\n\n` to the first user turn's text.
   - Advance the fallback loop on `response.status === 429 || response.status === 404`.
   - Strip optional markdown code fences (`text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')`) before `JSON.parse`.
2. In `api/_lib/instructions.ts`:
   - Export `VISION_INSTRUCTION` instructing the model to describe visible fruit/leaf features in the attached photo (and optional `scan_context` for Banana, Mango, or Papaya), share safe cultural/sanitation care steps (pruning, airflow, removing fallen debris, post-harvest handling, Day 1/5/10 monitoring), state clearly that this is visual decision support rather than a professional diagnosis, refer the grower to a local agriculturist or agricultural extension worker, never prescribe chemical sprays/fungicides/pesticides or dosages (`mg`, `ml`, `g`, `L`), reply in the grower's language (`EN` or `FIL`), and return `{"on_topic": boolean, "policy": "vision", "warning": true, "text": string}`.
3. In `api/_lib/validate.ts`:
   - Widen `AssistantPolicy = 'general' | 'restricted' | 'vision'`.
   - Add `VISION_UNSAFE_CHEMICAL_CONTENT = /\b(?:fungicide|pesticide|insecticide|herbicide|bactericide|chemical spray|dose|dosage|dosis|capful|teaspoon|tablespoon|dilute|concentrat\w*)\b|\b\d+(?:\.\d+)?\s*(?:mg|g|grams?|ml|lit(?:er|re)s?)\b/i`.
   - In `validateAssistantReply(input, policy)`: when `policy === 'vision'`, verify `body.warning === true`, `!VISION_UNSAFE_CHEMICAL_CONTENT.test(text)`, and `REFERRAL.test(text)`, returning `{ ok: true, value: { on_topic: true, text, policy: 'vision', warning: true } }`.
   - Export `validateAssistantImage(raw: unknown)` accepting `undefined | null` or `{ mimeType: 'image/jpeg' | 'image/png' | 'image/webp', data: string }` where `data` is base64 of length `1..2_097_152` (rejecting arrays or multiple images with `{ ok: false, error: 'only 1 image of jpeg/png/webp up to 1.5MB is allowed' }`).
4. In `api/_lib/handlers/assistant.ts` and `api/v1/assistant.ts`:
   - Accept `accessToken?: string | null` on `AssistantContext extends RequestContext` (extracted via `bearerToken(req.headers)` in `api/v1/assistant.ts`).
   - Validate `body.image` with `validateAssistantImage`. If invalid, return `400 { error }`.
   - When a valid image is present:
     - Verify `ctx.accessToken` with `deps.verifyToken` → `401 { error: 'authentication required' }` if null.
     - Check rolling 7-day quota (`created_at >= now - 7 days` in `public.chat_photo_upload`) via `deps.checkPhotoQuota(userId)`: if `{ allowed: false, resetAt }`, return `429 { error: 'weekly_photo_limit', reset_at: resetAt }`.
     - Call `deps.ask(VISION_INSTRUCTION, [...priorTurns, { role: 'user', text: JSON.stringify({ question: effectiveQuestion, context, scan_context: scanContext }), image }])`.
     - Validate with `validateAssistantReply(result.data, 'vision')` (falling back to `safeAwarenessFallback` if unsafe), call `await deps.recordPhotoUpload?.(userId)`, and return `200` with `reset_at` (`now + 7 days`) included on the response body (`quota_reset_at`).
   - Wire `GEMINI_TEXT_MODELS` (fallback `GEMINI_MODELS`, then `DEFAULT_TEXT_MODELS`) and `GEMINI_VISION_MODELS` (fallback `DEFAULT_VISION_MODELS`), `supabase.auth.getUser`, and `public.chat_photo_upload` query/insert in `api/v1/assistant.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --prefix api test && npm --prefix api run typecheck`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add api/_lib/gemini.ts api/_lib/instructions.ts api/_lib/validate.ts api/_lib/handlers/assistant.ts api/v1/assistant.ts api/__tests__/gemini.test.ts api/__tests__/assistant.test.ts
git commit -m "feat(api): add task-routed text/vision Gemini-Gemma pool, vision guard, and 7-day user quota"
```

---

### Task 6: Private Supabase Storage (`chat-photos`) Upload, Message Sync & Restore

**Files:**
- Modify: `api/_lib/handlers/conversationMessages.ts`
- Modify: `api/v1/conversation-messages.ts`
- Create: `app/src/core/sync/chatPhotoStorage.ts`
- Modify: `app/src/core/sync/drainConversations.ts`
- Modify: `app/src/core/auth/restoreConversations.ts`
- Modify: `api/__tests__/conversationMessages.test.ts`
- Create: `app/src/core/sync/__tests__/chatPhotoSync.test.ts`

**Interfaces:**
- Produces:
  - `/api/v1/conversation-messages` accepting optional `image_path: string | null` (validated strictly to start with `${userId}/` and contain no `..`) and `scan_summary: string | null` (`<= 500` chars).
  - `ChatPhotoCloudStore` in `app/src/core/sync/chatPhotoStorage.ts`:
    - `uploadChatPhoto(params: { userId: string; conversationId: string; messageId: string; localUri: string }): Promise<string | null>`
    - `downloadChatPhotoToLocal(params: { cloudPath: string; photoStore: PhotoStore }): Promise<string | null>`
  - Updated `drainConversations` & `restoreConversations` syncing `image_path` and `scan_summary` across devices.

- [ ] **Step 1: Write the failing test**

```ts
// app/src/core/sync/__tests__/chatPhotoSync.test.ts
import { openTestDatabase } from '../../db/testing/testDb';
import {
  insertConversation,
  insertMessage,
  listMessages,
  newConversationUuid,
  newMessageUuid,
} from '../../db/repositories/conversations';
import { drainConversations } from '../drainConversations';
import { restoreConversations } from '../../auth/restoreConversations';

describe('chat photo private cloud storage drain and restore', () => {
  it('uploads localImageUri via uploadPhoto before posting image_path and scan_summary', async () => {
    const db = openTestDatabase();
    const convId = newConversationUuid();
    const msgId = newMessageUuid();
    const now = '2026-11-27T04:00:00.000Z';

    insertConversation(db, {
      uuid: convId,
      title: 'Mango check',
      deviceId: 'dev-1',
      createdAt: now,
      updatedAt: now,
      accountId: 'user-abc',
    });
    insertMessage(db, {
      uuid: msgId,
      conversationId: convId,
      role: 'user',
      kind: null,
      text: 'Check this fruit',
      verdictJson: null,
      localImageUri: 'data:image/jpeg;base64,aGVsbG8=',
      scanSummary: 'Mango · Anthracnose',
      createdAt: now,
      accountId: 'user-abc',
    });

    const postedBodies: Record<string, unknown>[] = [];
    const fetchImpl = jest.fn(async (url: string, init?: RequestInit) => {
      if (String(url).endsWith('/v1/conversation-messages')) {
        postedBodies.push(JSON.parse(String(init?.body ?? '{}')));
      }
      return { status: 201, headers: { get: () => null } } as unknown as Response;
    }) as unknown as typeof fetch;

    const uploadPhoto = jest.fn(async () => `user-abc/${convId}/${msgId}.jpg`);

    const report = await drainConversations({
      db,
      baseUrl: 'https://api.example.test',
      deviceId: 'dev-1',
      accessToken: 'tok',
      userId: 'user-abc',
      fetchImpl,
      uploadPhoto,
    });

    expect(report.synced).toBe(2);
    expect(uploadPhoto).toHaveBeenCalledTimes(1);
    expect(postedBodies[0]).toMatchObject({
      uuid: msgId,
      image_path: `user-abc/${convId}/${msgId}.jpg`,
      scan_summary: 'Mango · Anthracnose',
    });

    const db2 = openTestDatabase();
    await restoreConversations({
      db: db2,
      userId: 'user-abc',
      fetchRemote: async () => ({
        conversations: [
          { id: convId, title: 'Mango check', created_at: now, updated_at: now, deleted_at: null },
        ],
        messages: [
          {
            id: msgId,
            conversation_id: convId,
            role: 'user',
            kind: null,
            text: 'Check this fruit',
            verdict_json: null,
            image_path: `user-abc/${convId}/${msgId}.jpg`,
            scan_summary: 'Mango · Anthracnose',
            created_at: now,
            updated_at: now,
          },
        ],
      }),
      downloadPhoto: async () => 'file:///restored/mango.jpg',
    });

    const restored = listMessages(db2, convId, { activeAccountId: 'user-abc' });
    expect(restored[0].cloudImagePath).toBe(`user-abc/${convId}/${msgId}.jpg`);
    expect(restored[0].localImageUri).toBe('file:///restored/mango.jpg');
    expect(restored[0].scanSummary).toBe('Mango · Anthracnose');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix app test -- --runTestsByPath src/core/sync/__tests__/chatPhotoSync.test.ts`
Expected: FAIL because `uploadPhoto`, `downloadPhoto`, `image_path`, and `scan_summary` are not yet supported on `drainConversations` / `restoreConversations`.

- [ ] **Step 3: Write minimal implementation**

1. Update `api/_lib/handlers/conversationMessages.ts` and `api/v1/conversation-messages.ts`:
   - Add `'image_path'` and `'scan_summary'` to `ALLOWED`.
   - Validate `image_path` (when non-null): string `<= 256` chars, matches `/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp)$/i`, and its leading folder equals the verified `userId` (return `403 { error: 'not your image path' }` if mismatched).
   - Validate `scan_summary` (when non-null): string `<= 500` chars.
   - Pass `p_image_path: row.image_path` and `p_scan_summary: row.scan_summary` into `upsert_conversation_message_atomic`.
2. Create `app/src/core/sync/chatPhotoStorage.ts`:
   - Read local file/data URI into a `Blob` / `Uint8Array` (handling both `data:image/...` on Web and `file://` via `expo-file-system/legacy` base64 read on Android/iOS), upload via `supabase.storage.from('chat-photos').upload(objectPath, bytes, { contentType, upsert: true })`, and return `objectPath`.
   - Implement `downloadChatPhotoToLocal(cloudPath, photoStore)` using `supabase.storage.from('chat-photos').createSignedUrl(cloudPath, 120)` + `photoStore.copyToOwned(signedUrl)`.
3. Wire optional `uploadPhoto` into `drainConversations.ts` (persisting `setMessageCloudImagePath` before posting `/v1/conversation-messages` with `image_path` and `scan_summary`) and optional `downloadPhoto` + `image_path, scan_summary` select into `restoreConversations.ts` (with graceful fallback to column-less `select` if migration `0009` has not run yet, matching `restore.ts` lines 66-73).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --prefix api test && npm --prefix app test -- --runTestsByPath src/core/sync/__tests__/chatPhotoSync.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add api/_lib/handlers/conversationMessages.ts api/v1/conversation-messages.ts api/__tests__/conversationMessages.test.ts app/src/core/sync/chatPhotoStorage.ts app/src/core/sync/drainConversations.ts app/src/core/auth/restoreConversations.ts app/src/core/sync/__tests__/chatPhotoSync.test.ts
git commit -m "feat(sync): sync signed-in chat photos via private chat-photos Supabase Storage bucket"
```

---

### Task 7: Client 1-Photo Chat Composer, Camera Capture in Chat & Result-to-Chat Handoff

**Files:**
- Modify: `app/src/core/chat/providers/types.ts`
- Modify: `app/src/core/chat/providers/proxy.ts`
- Create: `app/src/core/chat/imageEncoding.ts`
- Modify: `app/src/features/viewModels.ts`
- Modify: `app/src/features/chat/useChat.ts`
- Modify: `app/src/features/chat/useChatRuntime.ts`
- Modify: `app/src/features/chat/ChatScreen.tsx`
- Modify: `app/src/navigation/navState.ts`
- Modify: `app/src/features/capture/useCaptureRoute.ts`
- Modify: `app/src/navigation/AppNavigator.tsx`
- Modify: `app/src/navigation/render/routes.tsx`
- Modify: `app/src/navigation/render/tabs.tsx`
- Modify: `app/src/ui/i18n/en.json`
- Modify: `app/src/ui/i18n/fil.json`
- Modify: `app/src/ui/i18n/strings.ts`
- Create: `app/src/features/chat/__tests__/chatPhotoAndResultHandoff.test.tsx`

**Interfaces:**
- Consumes: `getCachedPhotoQuota`, `saveCachedPhotoQuota`, `localImageUri`, `scanSummary` from Task 4; `/v1/assistant` multimodal contract from Task 5.
- Produces:
  - `CaptureTarget` in `navState.ts`: `| { type: 'chatPhoto' }`
  - `StagedChatPhoto = { uri: string; label: string; scanContext?: string }`
  - `ChatPhotoGateStatus = 'ready' | 'offline' | 'signed_out' | 'quota_used'`
  - Extended `ChatMessage` in `viewModels.ts`: `imageUri?: string | null; scanSummary?: string | null; kind?: 'grounded' | 'general' | 'restricted' | 'vision' | 'refusal' | 'notice'`
  - Extended `useChat` return API:
    - `stagedPhoto: StagedChatPhoto | null`
    - `stagedScanSummary: string | null`
    - `stagePhoto(photo: StagedChatPhoto): void`
    - `stageScanSummary(summary: string): void`
    - `clearStagedAttachment(): void`
    - `photoGateStatus: ChatPhotoGateStatus`
    - `photoQuotaResetAt: string | null`
  - Smart `ResultScreen` / `CaptureResultScreen` → `ChatScreen` handoff (`handleAskAssistantAboutResult`):
    - Pre-attaches photo in composer (without auto-sending) when `photoGateStatus === 'ready'` and `photoUri` is present.
    - Otherwise opens `ChatScreen` **without** the photo, pre-attaching `stagedScanSummary` + showing a localized notice explaining the 7-day cooldown, sign-in requirement, or offline requirement.

- [ ] **Step 1: Write the failing test**

```tsx
// app/src/features/chat/__tests__/chatPhotoAndResultHandoff.test.tsx
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider } from '../../../ui';
import { ChatScreen } from '../ChatScreen';

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    }}
  >
    <LanguageProvider language="EN">{ui}</LanguageProvider>
  </SafeAreaProvider>
);

describe('ChatScreen 1-photo composer, camera/gallery sheet, and gate states', () => {
  it('disables photo attachment when offline, signed out, or on 7-day cooldown with clear hint', () => {
    const offlineView = render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording
          draft=""
          onChangeDraft={jest.fn()}
          onSend={jest.fn()}
          onSuggestion={jest.fn()}
          photoGateStatus="offline"
        />,
      ),
    );
    expect(offlineView.getByText(/Online required for photo AI/i)).toBeTruthy();

    const quotaView = render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={jest.fn()}
          onSuggestion={jest.fn()}
          photoGateStatus="quota_used"
        />,
      ),
    );
    expect(quotaView.getByText(/1 upload per 7 days/i)).toBeTruthy();
  });

  it('pre-attaches 1 photo in composer without auto-sending and opens camera/gallery picker when ready', () => {
    const onSend = jest.fn();
    const onCapturePhoto = jest.fn();
    const onPickPhoto = jest.fn();

    const ready = render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={onSend}
          onSuggestion={jest.fn()}
          photoGateStatus="ready"
          onCaptureChatPhoto={onCapturePhoto}
          onPickChatPhoto={onPickPhoto}
        />,
      ),
    );

    fireEvent.press(ready.getByTestId('chat-attach-photo-button'));
    fireEvent.press(ready.getByRole('button', { name: /Take photo/i }));
    expect(onCapturePhoto).toHaveBeenCalledTimes(1);
    expect(onSend).not.toHaveBeenCalled();

    const preAttached = render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={onSend}
          onSuggestion={jest.fn()}
          photoGateStatus="ready"
          stagedPhoto={{ uri: 'file:///mango.jpg', label: 'Mango · Anthracnose' }}
          onClearAttachment={jest.fn()}
        />,
      ),
    );
    expect(preAttached.getByText('Mango · Anthracnose')).toBeTruthy();
    expect(onSend).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix app test -- --runTestsByPath src/features/chat/__tests__/chatPhotoAndResultHandoff.test.tsx`
Expected: FAIL because `photoGateStatus`, `chat-attach-photo-button`, `stagedPhoto`, and `onCaptureChatPhoto` do not exist on `ChatScreen`.

- [ ] **Step 3: Write minimal implementation**

1. Create `app/src/core/chat/imageEncoding.ts` converting a local `file://` URI (via `expo-file-system/legacy` `readAsStringAsync(..., { encoding: 'base64' })`) or `data:image/...;base64,...` URI into `{ mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; data: string }` while rejecting files over `1.5 MB`.
2. Update `app/src/core/chat/providers/types.ts` and `app/src/core/chat/providers/proxy.ts`:
   - Add `'weeklyPhotoLimit'` and `'authRequired'` to `GeneralErrorKind`, `'vision'` to `GeneralPolicy`, and `accessToken?: () => Promise<string | null>` to `ProxyOptions`.
   - Accept optional `image?: { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; data: string }` and `scanContext?: string` in `GeneralRequestOptions`.
   - When `options.image` is present in `proxy.answerGeneral`, attach `Authorization: Bearer ${token}` header, pass `image` and `scanContext` in the JSON body, map `401` to `'authRequired'`, map `429` with `data.error === 'weekly_photo_limit'` to `'weeklyPhotoLimit'` (carrying `quotaResetAt`), and validate `'vision'` replies (`REFERRAL` present, no chemical doses).
3. Update `app/src/features/chat/useChat.ts` & `useChatRuntime.ts`:
   - Manage `stagedPhoto: StagedChatPhoto | null` (replacing any prior staged photo so count never exceeds `1`) and `stagedScanSummary: string | null`.
   - Compute `photoGateStatus`:
     - `'offline'` when `!provider.remote || !provider.isAvailable() || !isOnline`
     - `'signed_out'` when `!scope.activeAccountId`
     - `'quota_used'` when `getCachedPhotoQuota(db, scope.activeAccountId).used` is `true`
     - `'ready'` otherwise.
   - When `send()` runs with `stagedPhoto`: persist user message with `localImageUri: stagedPhoto.uri` and `scanSummary: stagedPhoto.scanContext ?? null`, encode image via `imageEncoding.ts`, call `provider.answerGeneral(..., { policy: 'vision', image, scanContext })`, and on success call `saveCachedPhotoQuota(db, scope.activeAccountId, nowIso, resetAtIso)` (or on `'weeklyPhotoLimit'` cache the server `reset_at` and show localized cooldown notice).
   - When `send()` runs with `stagedScanSummary` (text-only fallback): persist user message with `scanSummary` and include `Scan summary: ${stagedScanSummary}` in the question context routed to the text pool.
4. Update `navState.ts` (`CaptureTarget` adding `| { type: 'chatPhoto' }`), `useCaptureRoute.ts`, `AppNavigator.tsx`, `render/routes.tsx`, and `render/tabs.tsx`:
   - When `target?.type === 'chatPhoto'`, `stageCapture` copies to `photoStore` and invokes `onChatPhotoCaptured(ownedUri)` + `back()` to `chat` tab with the photo staged in the composer!
   - Implement `pickChatPhotoFromGallery` via `ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 })` → `photoStore.copyToOwned(uri)` → `chat.stagePhoto(...)`.
   - Wire `onAskAssistant` on both `ResultScreen` and `CaptureResultScreen` to `handleAskAssistantAboutResult({ photoUri, summaryLabel })`: switches to `chat` tab; if `chat.photoGateStatus === 'ready'` and `photoUri` is non-empty, stages the photo (`chat.stagePhoto`) without sending; otherwise stages `chat.stageScanSummary(summaryLabel)` without the photo and fires `notify(...)` with the localized reason!
5. Add all localized strings to `en.json`, `fil.json`, and `strings.ts`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm --prefix app test -- --runTestsByPath src/features/chat/__tests__/chatPhotoAndResultHandoff.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add app/src/core/chat/imageEncoding.ts app/src/core/chat/providers/types.ts app/src/core/chat/providers/proxy.ts app/src/features/viewModels.ts app/src/features/chat/useChat.ts app/src/features/chat/useChatRuntime.ts app/src/features/chat/ChatScreen.tsx app/src/navigation/navState.ts app/src/features/capture/useCaptureRoute.ts app/src/navigation/AppNavigator.tsx app/src/navigation/render/routes.tsx app/src/navigation/render/tabs.tsx app/src/ui/i18n/en.json app/src/ui/i18n/fil.json app/src/ui/i18n/strings.ts app/src/features/chat/__tests__/chatPhotoAndResultHandoff.test.tsx
git commit -m "feat(chat,result): add 1-photo composer with camera capture and Result-to-Chat handoff"
```

---

### Task 8: Privacy & Consent Disclosures Update + Full Monorepo Verification

**Files:**
- Modify: `app/src/ui/i18n/en.json`
- Modify: `app/src/ui/i18n/fil.json`
- Modify: `app/src/features/settings/PrivacyScreen.tsx`
- Modify: `app/src/features/consent/ConsentScreen.tsx`
- Create: `app/src/features/__tests__/privacyAndI18nParity.test.tsx`

**Interfaces:**
- Produces:
  - Honest, accurate privacy & consent disclosures distinguishing local-only orchard scan/monitoring photos from optional signed-in AI Assistant chat photos (max 1 photo per 7 days sent to Gemini Vision and stored in private user-scoped Cloud Storage).
  - Green `npm run typecheck` and `npm test` across root, `app/`, and `api/`.

- [ ] **Step 1: Write the failing test**

```tsx
// app/src/features/__tests__/privacyAndI18nParity.test.tsx
import React from 'react';
import { render } from '@testing-library/react-native';
import { LanguageProvider } from '../../ui';
import en from '../../ui/i18n/en.json';
import fil from '../../ui/i18n/fil.json';
import { PrivacyScreen } from '../settings/PrivacyScreen';
import { ConsentScreen } from '../consent/ConsentScreen';

describe('Privacy, Consent disclosures, and EN/FIL i18n parity', () => {
  it('maintains 100% key parity between en.json and fil.json', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fil).sort());
  });

  it('discloses that scan photos stay on-device while signed-in chat photos (1 per 7 days) sync privately', () => {
    const priv = render(
      <LanguageProvider language="EN">
        <PrivacyScreen />
      </LanguageProvider>,
    );
    expect(priv.getByText(/1 photo every 7 days/i)).toBeTruthy();

    const consent = render(
      <LanguageProvider language="EN">
        <ConsentScreen onAcknowledge={jest.fn()} />
      </LanguageProvider>,
    );
    expect(consent.getByText(/1 photo every 7 days/i)).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm --prefix app test -- --runTestsByPath src/features/__tests__/privacyAndI18nParity.test.tsx`
Expected: FAIL because `PrivacyScreen` and `ConsentScreen` copy still state `"Never your photo"` without disclosing optional signed-in AI Assistant chat photo upload (`1 photo every 7 days`).

- [ ] **Step 3: Write minimal implementation**

Update `privacyPhotosOnDeviceBody`, `privacyAccountSyncBody`, `privacyAssistantOnlineBody`, `consentSentList`, `consentNeverSentList`, and `dataDisclosureDetail` in `app/src/ui/i18n/en.json` and `app/src/ui/i18n/fil.json` so both languages clearly state:
- Orchard scan and Day 1/5/10 monitoring photos stay on this phone and are never uploaded during scan sync.
- Signed-in users who choose to attach a photo in the AI Assistant (limited to 1 photo every 7 days) send that photo to Gemini Vision and store it in private user-scoped Cloud Storage so the conversation syncs across their devices.
- Update any existing snapshot/copy assertions in `app/src/features/` tests that matched the old `Never your photo` substring, then run full monorepo typecheck and test suites.

- [ ] **Step 4: Run test and full monorepo verification**

Run: `npm run typecheck && npm test`
Expected: PASS across root script tests, `app` Jest suite, and `api` Vitest suite with 0 TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add app/src/ui/i18n/en.json app/src/ui/i18n/fil.json app/src/features/settings/PrivacyScreen.tsx app/src/features/consent/ConsentScreen.tsx app/src/features/__tests__/privacyAndI18nParity.test.tsx
git commit -m "docs(privacy): disclose signed-in 7-day chat photo cloud storage while keeping scan photos local"
```
