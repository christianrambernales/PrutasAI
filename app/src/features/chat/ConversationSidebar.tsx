import React, { useRef } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText, Col, Icon, IconButton, Row, SPACING, useT } from '../../ui';
import type { ConversationSummary } from '../../core/db/repositories/conversations';

export interface ConversationSidebarProps {
  visible: boolean;
  conversations: ConversationSummary[];
  activeId: string | null;
  onSelect: (uuid: string) => void;
  onNew: () => void;
  onClose: () => void;
  onRename: (uuid: string, title: string) => void;
  onDelete: (uuid: string) => void;
}

const WIDTH = 310;

export function ConversationSidebar(props: ConversationSidebarProps) {
  const t = useT();
  const translate = useRef(new Animated.Value(props.visible ? 0 : -WIDTH)).current;
  const newConversation = useRef<React.ElementRef<typeof Pressable> | null>(null);

  React.useEffect(() => {
    Animated.timing(translate, {
      toValue: props.visible ? 0 : -WIDTH,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [props.visible, translate]);

  // A sidebar is an overlay, so keyboard users need the same close priority
  // as Android Back. The native Back handler lives in AppNavigator; this is
  // the browser Escape counterpart, scoped to an open sidebar only.
  React.useEffect(() => {
    if (!props.visible || Platform.OS !== 'web') return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        props.onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [props.visible, props.onClose]);

  React.useEffect(() => {
    if (!props.visible) return undefined;
    const timer = setTimeout(() => (newConversation.current as any)?.focus?.(), 0);
    return () => clearTimeout(timer);
  }, [props.visible]);

  if (!props.visible) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable style={styles.backdrop} onPress={props.onClose} accessibilityLabel={t.closeConversations} />
      <Animated.View
        accessibilityRole="menu"
        accessibilityLabel={t.conversationsTitle}
        style={[styles.panel, { transform: [{ translateX: translate }] }]}
      >
        <LinearGradient
          colors={['#102418', '#0b1911']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.panelGradient}
        >
        {/* 1. Header with Past Chats title and Close button */}
        <Row justify="space-between" align="center" style={styles.header}>
          <AppText variant="bodySemi" color="#ffffff" accessibilityRole="header" style={{ flex: 1 }}>
            {t.sidebarPastChats}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.closeConversations}
            onPress={props.onClose}
            style={styles.closeHitTarget}
          >
            <View style={styles.closeCircle}>
              <Icon name="close" size={14} color="#e2e8f0" />
            </View>
          </Pressable>
        </Row>

        {/* 2. New Chat Action (Prototype Orange Gradient CTA) */}
        <Pressable
          ref={newConversation}
          accessibilityRole="button"
          accessibilityLabel={t.newConversation}
          onPress={() => { props.onNew(); props.onClose(); }}
          style={({ pressed }) => [styles.newActionWrap, pressed && { opacity: 0.9 }]}
        >
          <LinearGradient
            colors={['#c2410c', '#ea580c']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.newAction}
          >
            <Row gap={SPACING.xs} align="center" justify="center">
              <Icon name="plus" size={16} color="#ffffff" />
              <AppText variant="secondarySemi" color="#ffffff">
                {t.sidebarNewChat}
              </AppText>
            </Row>
          </LinearGradient>
        </Pressable>

        {/* 3. Recent Conversations Section Title */}
        <View style={styles.sectionHeading}>
          <AppText variant="badge" color="#86efac" style={styles.sectionHeadingText}>
            {t.recentConversations}
          </AppText>
        </View>

        {/* 4. Conversations List */}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 4 }} showsVerticalScrollIndicator={false}>
          {props.conversations.length === 0 ? (
            <Col gap={SPACING.xs} style={{ padding: SPACING.md }}>
              <AppText variant="bodySemi" color="#86efac">
                {t.conversationsTitle}
              </AppText>
              <AppText variant="secondary" color="#cbd5e1">
                {t.noSavedConversationsYet}
              </AppText>
              <AppText variant="secondary" color="#94a3b8">
                {t.startNewConversationWhenReady}
              </AppText>
            </Col>
          ) : (
            props.conversations.map((c, i) => {
              const id = c.uuid || (c as any).id;
              const isActive = id === props.activeId;
              const title = c.title || (c as any).titleEn || (c as any).titleFil || '';
              return (
                <View
                  key={id}
                  style={[
                    styles.chatHistoryItem,
                    isActive && styles.chatHistoryItemActive,
                    { zIndex: props.conversations.length - i },
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={title}
                    onPress={() => { props.onSelect(id); props.onClose(); }}
                    style={styles.chatHistoryTitlePressable}
                  >
                    <AppText
                      variant="secondarySemi"
                      color={isActive ? '#ffffff' : '#cbd5e1'}
                      numberOfLines={1}
                    >
                      {title}
                    </AppText>
                  </Pressable>

                  <IconButton
                    icon="trash"
                    size={18}
                    color="#f87171"
                    accessibilityLabel={t.chatMoveToTrash}
                    onPress={() => props.onDelete(id)}
                  />
                </View>
              );
            })
          )}
        </ScrollView>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 25, 17, 0.62)',
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: WIDTH,
    maxWidth: '82%',
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    borderRightWidth: 1,
    borderRightColor: 'rgba(134, 239, 172, 0.16)',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 14, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 36,
    elevation: 16,
  },
  panelGradient: {
    flex: 1,
    paddingTop: 34,
    paddingHorizontal: 14,
    paddingBottom: 18,
  },
  header: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(134, 239, 172, 0.14)',
    marginBottom: 12,
  },
  closeHitTarget: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  closeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newActionWrap: {
    borderRadius: 14,
    marginBottom: 12,
    shadowColor: '#c2410c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  newAction: {
    minHeight: 44,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeading: {
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  sectionHeadingText: {
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chatHistoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    minHeight: 48,
    backgroundColor: 'transparent',
  },
  chatHistoryItemActive: {
    backgroundColor: 'rgba(34, 107, 66, 0.34)',
    borderColor: 'rgba(134, 239, 172, 0.2)',
    borderLeftWidth: 3.5,
    borderLeftColor: '#ea580c',
  },
  chatHistoryTitlePressable: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  justified: {
    textAlign: 'justify',
  },
});

/** A PanResponder that opens the sidebar on a left-to-right swipe starting near the screen's left edge. */
export const EDGE_WIDTH = 24;

/**
 * True when a gesture that began at `startX` is a deliberate left-to-right
 * edge swipe rather than a tap or a vertical scroll.
 *
 * The start position is what matters, not where the finger is now: by the time
 * the drag is long enough to recognise, it has already left the edge strip.
 */
export function isEdgeSwipe(startX: number, dx: number, dy: number, edgeWidth = EDGE_WIDTH): boolean {
  return startX <= edgeWidth && dx > 10 && Math.abs(dy) < 30;
}

/** True when a released edge swipe travelled far enough to open the sidebar. */
export function opensSidebar(dx: number): boolean {
  return dx > 40;
}

export function useEdgeSwipe(onOpen: () => void, edgeWidth = EDGE_WIDTH) {
  const startX = useRef(0);
  return useRef(
    PanResponder.create({
      // Claimed on press, not on the first move. The gesture leaves the edge
      // strip within a few pixels, and once it does, the strip is no longer in
      // the event path — so a responder that waits for a move is never asked
      // for one again. Deciding at press is what keeps the negotiation alive.
      //
      // This is why ChatScreen lays the handlers on a narrow strip rather than
      // on an ancestor of the transcript: claiming here costs only the
      // leftmost `edgeWidth` of the message list, where the alternative was
      // claiming across the whole screen.
      onStartShouldSetPanResponder: evt => {
        startX.current = evt.nativeEvent.pageX;
        return startX.current <= edgeWidth;
      },
      // A gesture that began outside the strip can still become an edge swipe
      // if it started on an ancestor that never claimed it.
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        isEdgeSwipe(startX.current, gesture.dx, gesture.dy, edgeWidth),
      onPanResponderRelease: (_evt, gesture) => {
        if (opensSidebar(gesture.dx)) onOpen();
      },
    }),
  ).current;
}
