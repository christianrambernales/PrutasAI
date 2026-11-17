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
        {/* 1. Header with Past Chats title and Close button */}
        <Row justify="space-between" align="center" style={styles.header}>
          <Row gap={SPACING.xs} align="center" style={{ flex: 1 }}>
            <Icon name="leaf" size={18} color="#86efac" />
            <AppText variant="bodySemi" color="#ffffff" accessibilityRole="header">
              {t.sidebarPastChats}
            </AppText>
          </Row>
          <IconButton
            icon="close"
            size={20}
            color="#cbd5e1"
            accessibilityLabel={t.closeConversations}
            onPress={props.onClose}
          />
        </Row>

        {/* 2. New Chat Action */}
        <Pressable
          ref={newConversation}
          accessibilityRole="button"
          accessibilityLabel={t.newConversation}
          onPress={() => { props.onNew(); props.onClose(); }}
          style={styles.newAction}
        >
          <Row gap={SPACING.xs} align="center">
            <Icon name="plus" size={16} color="#ffffff" />
            <AppText variant="secondarySemi" color="#ffffff">
              {t.sidebarNewChat}
            </AppText>
          </Row>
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
              <AppText variant="secondary" color="#cbd5e1" style={styles.justified}>
                {t.noSavedConversationsYet}
              </AppText>
              <AppText variant="secondary" color="#94a3b8" style={styles.justified}>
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
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: WIDTH,
    maxWidth: '82%',
    backgroundColor: '#0e1711',
    borderRightWidth: 1,
    borderRightColor: '#1f3024',
    paddingTop: SPACING.xl,
    paddingHorizontal: 16,
    paddingBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 10, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 16,
  },
  header: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1f3024',
    marginBottom: 16,
  },
  newAction: {
    minHeight: 48,
    backgroundColor: '#17271c',
    borderWidth: 1,
    borderColor: '#1f3024',
    borderRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    marginBottom: 16,
  },
  sectionHeading: {
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  sectionHeadingText: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  chatHistoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 10,
    paddingVertical: 4,
    borderRadius: 10,
    minHeight: 48,
    backgroundColor: 'transparent',
  },
  chatHistoryItemActive: {
    backgroundColor: '#17271c',
    borderLeftWidth: 3,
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
