import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isMotionInstant, NATIVE_DRIVER, usePressScale, useReducedMotion } from '../motion';
import { COLORS, RADIUS, SPACING } from '../tokens';
import { Icon, IconName } from './Icon';
import { AppText, Col, Row } from './primitives';
import { useT } from '../i18n/LanguageContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const ScreenInsetContext = createContext(false);

/**
 * Screen background, inset from the status bar. `SafeAreaView` from react-native
 * is iOS-only — on Android, the target platform, it is a plain View — so the top
 * inset is taken from react-native-safe-area-context instead. Nested Screens
 * skip duplicating the top inset.
 */
export function Screen({ style, children, ...rest }: ViewProps) {
  const insets = useSafeAreaInsets();
  const alreadyInset = useContext(ScreenInsetContext);
  return (
    <ScreenInsetContext.Provider value={true}>
      <View {...rest} style={[styles.screen, { paddingTop: alreadyInset ? 0 : insets.top }, style]}>
        {children}
      </View>
    </ScreenInsetContext.Provider>
  );
}

export function ScreenBody({ children, scrollKey }: { children: React.ReactNode; scrollKey?: string }) {
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.body}
      contentContainerStyle={styles.bodyContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {children}
    </ScrollView>
  );
}

export interface HeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  action?: IconName;
  actionLabel?: string;
  onAction?: () => void;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Accessible 56dp top header with optional 48x48dp back button, semantic header
 * title, and optional single 48x48dp right action.
 */
export function Header({
  title,
  subtitle,
  onBack,
  backLabel,
  action,
  actionLabel,
  onAction,
  right,
  style,
  testID,
}: HeaderProps) {
  const t = useT();
  const [focused, setFocused] = useState<'back' | 'action' | null>(null);
  return (
    <Row testID={testID ?? 'header'} gap={SPACING.sm} style={[styles.header, style]}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel ?? t.goBack}
          onPress={onBack}
          onFocus={() => setFocused('back')}
          onBlur={() => setFocused(null)}
          style={({ pressed }) => [
            styles.chromeAction,
            pressed && styles.chromeActionPressed,
            focused === 'back' && styles.headerFocus,
          ]}
        >
          <Icon name="arrowLeft" size={24} color={COLORS.surface} />
        </Pressable>
      ) : null}
      <Col gap={2} style={[styles.headerTitleCol, !onBack && { paddingLeft: SPACING.sm }]}>
        <AppText variant="heading" color={COLORS.surface} accessibilityRole="header" style={{ flexShrink: 1 }}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="secondary" color={COLORS.primarySurface}>
            {subtitle}
          </AppText>
        ) : null}
      </Col>
      {right}
      {!right && action && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel ?? t.moreOptions}
          onPress={onAction}
          onFocus={() => setFocused('action')}
          onBlur={() => setFocused(null)}
          style={({ pressed }) => [
            styles.chromeAction,
            pressed && styles.chromeActionPressed,
            focused === 'action' && styles.headerFocus,
          ]}
        >
          <Icon name={action} size={22} color={COLORS.surface} />
        </Pressable>
      ) : null}
    </Row>
  );
}

export function AppBar({
  title,
  subtitle,
  onBack,
  action,
  actionLabel,
  onAction,
  menu,
  onMenu,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  action?: IconName;
  /** Names the action for assistive tech; an icon alone announces nothing. */
  actionLabel?: string;
  onAction?: () => void;
  /** A persistent leading icon independent of onBack — e.g. the chat sidebar's menu button. */
  menu?: IconName;
  onMenu?: () => void;
  right?: React.ReactNode;
}) {
  const t = useT();
  const [focused, setFocused] = useState<string | null>(null);
  return (
    <Row gap={SPACING.md - 4} style={styles.appBar}>
      {menu && onMenu ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t.openMenu} onPress={onMenu} onFocus={() => setFocused('menu')} onBlur={() => setFocused(null)} hitSlop={12} style={[styles.chromeAction, focused === 'menu' && styles.headerFocus]}>
          <Icon name={menu} size={24} color={COLORS.surface} />
        </Pressable>
      ) : null}
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t.goBack} onPress={onBack} onFocus={() => setFocused('back')} onBlur={() => setFocused(null)} hitSlop={12} style={[styles.chromeAction, focused === 'back' && styles.headerFocus]}>
          <Icon name="arrowLeft" size={24} color={COLORS.surface} />
        </Pressable>
      ) : null}
      <Col gap={4} style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="xl" color={COLORS.surface} accessibilityRole="header">{title}</AppText>
        {subtitle ? (
          <AppText variant="sm" color={COLORS.primarySurface}>
            {subtitle}
          </AppText>
        ) : null}
      </Col>
      {right}
      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel ?? (action === 'refresh' ? t.refreshClimate : action === 'search' ? t.searchScans : action === 'trash' ? t.trashRow : t.moreOptions)}
          onPress={onAction}
          onFocus={() => setFocused('action')}
          onBlur={() => setFocused(null)}
          hitSlop={12}
          style={[styles.chromeAction, focused === 'action' && styles.headerFocus]}
        >
          <Icon name={action} size={22} color={COLORS.surface} />
        </Pressable>
      ) : null}
    </Row>
  );
}

/**
 * Transient feedback strip. Used where a control's backing service does not
 * exist yet: pressing it must still say something truthful rather than appear
 * broken.
 */
export function NoticeBar({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  const t = useT();
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const opacity = useRef(new Animated.Value(instant ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(instant ? 0 : 12)).current;

  useEffect(() => {
    if (instant) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0);
    translateY.setValue(12);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        speed: 24,
        bounciness: 4,
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [instant, message, opacity, translateY]);

  return (
    <Animated.View
      style={[
        styles.noticeWrap,
        !instant ? { opacity, transform: [{ translateY }] } : undefined,
      ]}
    >
      <Row gap={SPACING.sm} style={styles.notice}>
        <View style={styles.noticeIconBadge}>
          <Icon name="info" size={16} color={COLORS.primary} />
        </View>
        <AppText variant="secondarySemi" color={COLORS.text} style={styles.noticeText}>
          {message}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.dismiss}
          onPress={onDismiss}
          hitSlop={12}
          style={({ pressed }) => [styles.chromeAction, pressed && styles.noticeDismissPressed]}
        >
          <Icon name="close" size={16} color={COLORS.textSecondary} />
        </Pressable>
      </Row>
    </Animated.View>
  );
}

export interface TabItem {
  key: string;
  label: string;
  icon: IconName;
}

function BottomNavTabButton({
  tab,
  on,
  tabLabel,
  focused,
  onPress,
  onFocusTarget,
  onClearFocus,
}: {
  tab: TabItem;
  on: boolean;
  tabLabel: string;
  focused: boolean;
  onPress: () => void;
  onFocusTarget: (target?: unknown) => void;
  onClearFocus: () => void;
}) {
  const reduced = useReducedMotion();
  const instant = isMotionInstant(reduced);
  const press = usePressScale(false, 0.91);
  const activeScale = useRef(new Animated.Value(on ? 1.06 : 1)).current;
  const activeLift = useRef(new Animated.Value(on ? -1.5 : 0)).current;
  const pointerDownRef = useRef(false);

  useEffect(() => {
    if (instant) {
      activeScale.setValue(on ? 1.06 : 1);
      activeLift.setValue(on ? -1.5 : 0);
      return;
    }
    Animated.parallel([
      Animated.spring(activeScale, {
        toValue: on ? 1.06 : 1,
        speed: 24,
        bounciness: 6,
        useNativeDriver: NATIVE_DRIVER,
      }),
      Animated.spring(activeLift, {
        toValue: on ? -1.5 : 0,
        speed: 24,
        bounciness: 5,
        useNativeDriver: NATIVE_DRIVER,
      }),
    ]).start();
  }, [activeLift, activeScale, instant, on]);

  return (
    <AnimatedPressable
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={tabLabel}
      onPressIn={() => {
        pointerDownRef.current = true;
        onClearFocus();
        press.onPressIn();
      }}
      onPressOut={() => {
        press.onPressOut();
      }}
      onPress={() => {
        pointerDownRef.current = false;
        onClearFocus();
        onPress();
      }}
      onFocus={event => {
        if (pointerDownRef.current) {
          pointerDownRef.current = false;
          onClearFocus();
          return;
        }
        onFocusTarget((event as { target?: unknown })?.target);
      }}
      onBlur={() => {
        pointerDownRef.current = false;
        onClearFocus();
      }}
      style={[styles.navItem, focused && styles.navFocus, press.scaleStyle]}
    >
      <Animated.View
        style={[
          styles.navPill,
          on && styles.navPillOn,
          !instant && { transform: [{ translateY: activeLift }, { scale: activeScale }] },
        ]}
      >
        <Icon name={tab.icon} size={20} color={on ? COLORS.primary : '#64748b'} />
      </Animated.View>
      <AppText
        variant={on ? 'xsSemi' : 'xs'}
        color={on ? COLORS.primary : '#64748b'}
        center
        numberOfLines={1}
        style={[styles.navLabel, on && styles.navLabelActive]}
      >
        {tab.label}
      </AppText>
    </AnimatedPressable>
  );
}

export function BottomNav({
  tabs,
  active,
  onSelect,
  onScan,
}: {
  tabs?: TabItem[];
  active: string;
  onSelect: (key: string) => void;
  onScan: () => void;
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [focused, setFocused] = useState<string | null>(null);
  const pointerDownRef = useRef(false);
  const scanPress = usePressScale(false, 0.9);
  const resolvedTabs: TabItem[] = tabs ?? [
    { key: 'home', label: t.tabHome, icon: 'home' },
    { key: 'monitoring', label: t.tabMonitoring, icon: 'monitoring' },
    { key: 'chat', label: t.tabAssistant, icon: 'chat' },
    { key: 'account', label: t.tabAccount, icon: 'account' },
  ];
  const left = resolvedTabs.slice(0, 2);
  const right = resolvedTabs.slice(2);

  const handleFocus = (key: string, target?: unknown) => {
    if (pointerDownRef.current) {
      pointerDownRef.current = false;
      setFocused(null);
      return;
    }
    if (Platform.OS === 'web' && target && typeof (target as { matches?: (s: string) => boolean }).matches === 'function') {
      try {
        if (!(target as { matches: (s: string) => boolean }).matches(':focus-visible')) {
          setFocused(null);
          return;
        }
      } catch {
        // Fallback when selector unsupported.
      }
    }
    setFocused(key);
  };

  const item = (tab: TabItem) => {
    const on = tab.key === active;
    const tabLabel = tab.key === 'account' ? `${tab.label}, ${t.settings}` : tab.label;
    return (
      <BottomNavTabButton
        key={tab.key}
        tab={tab}
        on={on}
        tabLabel={tabLabel}
        focused={focused === tab.key}
        onPress={() => onSelect(tab.key)}
        onFocusTarget={target => handleFocus(tab.key, target)}
        onClearFocus={() => setFocused(null)}
      />
    );
  };

  return (
    // The outer wrapper owns the system bottom inset once. The pill can grow
    // with translated/scaled labels and never covers the scrolling content.
    <View testID="bottom-nav" style={[styles.nav, { paddingBottom: insets.bottom + 14 }]}>
      <Row testID="bottom-nav-pill" align="stretch" style={styles.navRow}>
        {left.map(item)}
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t.scanHeadline}
          onPressIn={() => {
            pointerDownRef.current = true;
            setFocused(null);
            scanPress.onPressIn();
          }}
          onPressOut={() => {
            scanPress.onPressOut();
          }}
          onPress={() => {
            pointerDownRef.current = false;
            setFocused(null);
            onScan();
          }}
          onFocus={event => handleFocus('scan', (event as { target?: unknown })?.target)}
          onBlur={() => {
            pointerDownRef.current = false;
            setFocused(null);
          }}
          style={[styles.navItem, styles.centerScanContainer, focused === 'scan' && styles.navFocus]}
        >
          <Animated.View style={scanPress.scaleStyle}>
            <LinearGradient
              testID="bottom-nav-fab"
              colors={['#c2410c', '#ea580c']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.fab}
            >
              <Icon name="camera" size={23} color="#ffffff" />
            </LinearGradient>
          </Animated.View>
          <AppText
            variant="xsSemi"
            color={active === 'scan' ? '#c2410c' : '#64748b'}
            center
            numberOfLines={1}
            style={[
              styles.navLabel,
              styles.centerScanLabel,
              active === 'scan' && styles.centerScanLabelActive,
            ]}
          >
            {t.tabScan}
          </AppText>
        </AnimatedPressable>
        {right.map(item)}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  body: { flex: 1 },
  bodyContent: { paddingBottom: SPACING.lg, backgroundColor: COLORS.background, flexGrow: 1 },
  header: {
    minHeight: 56,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  appBar: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  chromeAction: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent', borderRadius: RADIUS.button },
  chromeActionPressed: { backgroundColor: COLORS.primaryDark },
  headerFocus: { borderColor: COLORS.surface },
  navFocus: { borderColor: COLORS.focus },
  nav: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 14,
    paddingTop: 4,
  },
  noticeWrap: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  notice: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.16)',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    paddingLeft: SPACING.sm + 4,
    paddingRight: SPACING.xs,
    paddingVertical: SPACING.xs + 2,
    shadowColor: '#0f2316',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  noticeIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeText: {
    flex: 1,
  },
  noticeDismissPressed: {
    backgroundColor: COLORS.primarySurface,
  },
  navRow: {
    height: 64,
    minHeight: 64,
    borderRadius: 36,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.12)',
    shadowColor: '#0f2316',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
    paddingTop: 5,
    paddingBottom: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  navItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 2,
    borderRadius: RADIUS.button,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  navLabel: {
    alignSelf: 'stretch',
    flexShrink: 1,
    fontSize: 11,
    lineHeight: 13.5,
    fontWeight: '600',
    color: '#64748b',
  },
  navLabelActive: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  centerScanContainer: { minHeight: 48 },
  centerScanLabel: {
    fontWeight: '700',
    color: '#64748b',
    marginTop: 2,
  },
  centerScanLabelActive: {
    color: '#c2410c',
    fontWeight: '800',
  },
  navPill: { width: 34, height: 26, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  navPillOn: { backgroundColor: 'rgba(21, 77, 46, 0.1)' },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    marginTop: -24,
    borderWidth: 3,
    borderColor: '#ffffff',
    backgroundColor: '#c2410c',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#c2410c',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
});
