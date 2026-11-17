import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
  type GestureResponderHandlers,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AppText,
  BtnOutline,
  Col,
  COLORS,
  Divider,
  type EvidenceStatus,
  FONTS,
  FrostedCard,
  GreenTopCell,
  Icon,
  RADIUS,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  type StatusBadgeVariant,
  useT,
} from '../../ui';
import type { ChatMessage, Suitability } from '../viewModels';
import { EDGE_WIDTH } from './ConversationSidebar';
import { TypingIndicator } from './TypingIndicator';

export interface ChatScreenProps {
  messages: ChatMessage[];
  suggestions: string[];
  curatedWording: boolean;
  draft: string;
  onChangeDraft: (text: string) => void;
  onSend: () => void;
  onSuggestion: (text: string) => void;
  pending?: boolean;
  onRetry?: () => void;
  edgeSwipeHandlers?: GestureResponderHandlers;
  onOpenConversations?: () => void;
  onNewConversation?: () => void;
  onOpenDrawer?: () => void;
  onNewChat?: () => void;
  activeTitle?: string;
  style?: StyleProp<ViewStyle>;
}

function evidenceBadgeVariant(status: EvidenceStatus): StatusBadgeVariant {
  switch (status) {
    case 'optimal':
      return 'healthy';
    case 'tolerated':
      return 'warning';
    case 'outside':
      return 'severe';
    default:
      return 'offline';
  }
}

function evidenceStatusLabel(status: EvidenceStatus, t: ReturnType<typeof useT>): string {
  switch (status) {
    case 'optimal':
      return t.evidenceOptimal;
    case 'tolerated':
      return t.evidenceTolerated;
    case 'outside':
      return t.evidenceOutside;
    default:
      return t.evidenceUnknown;
  }
}

function VerdictCard({ verdict }: { verdict: Suitability }) {
  const t = useT();
  return (
    <FrostedCard accentBorder="amber" surfaceColor="#faf8f3" style={styles.verdictCard}>
      <Col gap={SPACING.sm}>
        <Col gap={2}>
          <AppText variant="bodySemi" color={COLORS.warningText}>
            {verdict.headline}
          </AppText>
          <AppText variant="secondary" color={COLORS.textSecondary}>
            {verdict.fruitName}
          </AppText>
        </Col>

        <AppText
          testID="suitability-provisional-warning"
          variant="secondary"
          color={COLORS.warningText}
          style={styles.justified}
        >
          {verdict.provisional !== false ? t.climateProvisionalWarning : t.climateNoCropRequirements}
        </AppText>

        {(verdict.missingFields?.length ?? 0) > 0 ? (
          <AppText variant="secondary" color={COLORS.warningText} style={styles.justified}>
            {t.climateMissingEvidence(
              (verdict.missingFields ?? [])
                .map(field =>
                  field === 'elevation'
                    ? t.elevation
                    : field === 'temperature'
                      ? t.meanAnnualTemperature
                      : field === 'rainfall'
                        ? t.annualTotal
                        : field === 'crop requirements'
                          ? t.climateCropRequirements
                          : t.climateHistoricalData,
                )
                .join(', '),
            )}
          </AppText>
        ) : null}

        <Divider />

        <Col gap={SPACING.xs}>
          {verdict.evidence.map((ev, i) => (
            <Col key={ev.label}>
              {i > 0 ? <Divider /> : null}
              <Row justify="space-between" align="center" gap={SPACING.sm} style={styles.evidenceRow}>
                <AppText variant="secondary" color={COLORS.textSecondary} style={styles.flexText}>
                  {ev.label}
                </AppText>
                <AppText variant="secondarySemi">{ev.value}</AppText>
                <StatusBadge
                  variant={evidenceBadgeVariant(ev.status)}
                  label={evidenceStatusLabel(ev.status, t)}
                />
              </Row>
            </Col>
          ))}
        </Col>

        <Divider />

        <Col gap={SPACING.xs}>
          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
            {verdict.evidenceFetchedAt != null
              ? verdict.evidenceCached
                ? t.climateCachedEvidence(new Date(verdict.evidenceFetchedAt).toISOString().slice(0, 10))
                : t.climateEvidenceUpdated(new Date(verdict.evidenceFetchedAt).toISOString().slice(0, 10))
              : t.climateEvidenceDateUnavailable}
          </AppText>
          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
            {verdict.evidencePeriod
              ? t.climateEvidencePeriod(verdict.evidencePeriod.fromYear, verdict.evidencePeriod.toYear)
              : t.climateEvidencePeriodUnavailable}
          </AppText>
          <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
            {verdict.evidenceSource
              ? t.climateHistoricalSource(verdict.evidenceSource)
              : t.climateEvidenceSourceUnavailable}
          </AppText>
        </Col>

        <AppText variant="secondary" color={COLORS.textLight} style={styles.justified}>
          {verdict.basisLabel}
        </AppText>
        <AppText variant="secondary" color={COLORS.textLight} style={styles.justified}>
          {verdict.sourceLabel}
        </AppText>
      </Col>
    </FrostedCard>
  );
}

export function ChatScreen(props: ChatScreenProps) {
  const {
    messages,
    suggestions,
    curatedWording,
    draft,
    onChangeDraft,
    onSend,
    onSuggestion,
    pending = false,
    onRetry,
    edgeSwipeHandlers,
    onOpenConversations,
    onNewConversation,
    onOpenDrawer,
    onNewChat,
    activeTitle,
    style,
  } = props;

  const openConversations = onOpenConversations ?? onOpenDrawer;
  const newConversation = onNewConversation ?? onNewChat;

  const t = useT();
  const scrollRef = useRef<ScrollView>(null);
  const [composerFocused, setComposerFocused] = useState(false);
  const [focusedChip, setFocusedChip] = useState<string | null>(null);

  const canSend = !pending && draft.trim().length > 0;
  const greetingText = curatedWording ? t.chatGreetingOffline : t.chatGreetingOnline;

  return (
    <Screen testID="chat-screen" style={style}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.body} {...(edgeSwipeHandlers ?? {})}>
          {edgeSwipeHandlers ? <View style={styles.edgeCatcher} pointerEvents="box-none" /> : null}

          {/* 1. GreenTopCell Header */}
          <GreenTopCell
            testID="chat-top-cell"
            title={activeTitle ?? t.titleAssistant}
            leftAction={
              openConversations ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.chatConversations}
                  onPress={openConversations}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.drawerButton}
                >
                  <Icon name="menu" size={20} color="#ffffff" />
                </Pressable>
              ) : undefined
            }
            rightAction={
              newConversation ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.newConversation}
                  onPress={newConversation}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.headerNewPill}
                >
                  <Text style={styles.headerNewPillText}>{`+ ${t.newConversation}`}</Text>
                </Pressable>
              ) : undefined
            }
          />

          {/* 2. Mode Badge + Decision-Support & Privacy Notices */}
          <Col gap={SPACING.xs} style={styles.bannerGroup}>
            <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
              <StatusBadge
                variant={curatedWording ? 'info' : 'healthy'}
                label={curatedWording ? t.chatModeOffline : t.chatModeOnline}
                testID="chat-mode-badge"
              />
            </Row>
            <Row gap={SPACING.xs} align="center" style={styles.infoBanner}>
              <Icon name="info" size={16} color={COLORS.info} />
              <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
                {t.chatDecisionSupportBanner}
              </AppText>
            </Row>
            <Row gap={SPACING.xs} align="center" style={styles.warningBanner}>
              <Icon name="warning" size={16} color={COLORS.warningText} />
              <AppText
                variant="secondary"
                color={COLORS.warningText}
                style={[styles.flexText, styles.justified]}
              >
                {t.chatPrivacyWarning}
              </AppText>
            </Row>
          </Col>

          {/* 3. Transcript Messages List */}
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={styles.messagesContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          >
            <Col gap={SPACING.sm}>
              {messages.length === 0 ? (
                <Col gap={SPACING.sm}>
                  <FrostedCard surfaceColor="#ffffff" style={styles.botCard}>
                    <Col gap={SPACING.xs}>
                      <Row gap={SPACING.xs} align="center">
                        <Icon name="leaf" size={16} color="#154d2e" />
                        <AppText variant="secondarySemi" color="#154d2e">
                          {t.assistantBotName}
                        </AppText>
                      </Row>
                      <AppText variant="body" color={COLORS.text} style={styles.justified}>
                        {greetingText}
                      </AppText>
                    </Col>
                  </FrostedCard>

                  {suggestions.length > 0 ? (
                    <Row gap={SPACING.xs} wrap>
                      {suggestions.map(item => (
                        <Pressable
                          key={item}
                          accessibilityRole="button"
                          accessibilityLabel={item}
                          onPress={() => onSuggestion(item)}
                          onFocus={() => setFocusedChip(item)}
                          onBlur={() => setFocusedChip(cur => (cur === item ? null : cur))}
                          style={({ pressed }) => [
                            styles.suggestionChip,
                            pressed && styles.pressed,
                            focusedChip === item && styles.focused,
                          ]}
                        >
                          <AppText variant="secondarySemi" color="#154d2e">
                            {item}
                          </AppText>
                        </Pressable>
                      ))}
                    </Row>
                  ) : null}
                </Col>
              ) : (
                messages.map((msg, index) => {
                  if (msg.role === 'user') {
                    return (
                      <View key={msg.id} style={styles.userBubble}>
                        <AppText variant="body" color="#ffffff" style={styles.justified}>
                          {msg.text}
                        </AppText>
                      </View>
                    );
                  }

                  if (msg.kind === 'notice') {
                    const prevAssistant = [...messages.slice(0, index)]
                      .reverse()
                      .find(m => m.role === 'assistant' && m.kind !== 'notice');
                    const noticeTargetId = prevAssistant?.id ?? msg.id;
                    return (
                      <View
                        key={msg.id}
                        testID={`rephrase-notice-${noticeTargetId}`}
                        style={styles.rephraseNotice}
                      >
                        <AppText
                          variant="secondary"
                          color={COLORS.warningText}
                          style={styles.justified}
                        >
                          {msg.text}
                        </AppText>
                      </View>
                    );
                  }

                  return (
                    <FrostedCard key={msg.id} surfaceColor="#ffffff" style={styles.botCard}>
                      <Col gap={SPACING.xs}>
                        {msg.kind === 'restricted' ? (
                          <View style={styles.restrictedNotice}>
                            <Col gap={2}>
                              <AppText variant="secondarySemi" color={COLORS.warningText}>
                                {t.restrictedGuidance}
                              </AppText>
                              <AppText
                                variant="secondary"
                                color={COLORS.warningText}
                                style={styles.justified}
                              >
                                {t.restrictedWarning}
                              </AppText>
                            </Col>
                          </View>
                        ) : null}

                        {msg.kind === 'general' ? (
                          <View style={styles.generalNotice}>
                            <Col gap={2}>
                              <AppText variant="secondarySemi" color={COLORS.info}>
                                {t.generalGuidance}
                              </AppText>
                              <AppText
                                variant="secondary"
                                color={COLORS.textSecondary}
                                style={styles.justified}
                              >
                                {t.notFromKnowledgeBase}
                              </AppText>
                            </Col>
                          </View>
                        ) : null}

                        <AppText variant="body" color={COLORS.text} style={styles.justified}>
                          {msg.text}
                        </AppText>

                        {msg.kind === 'grounded' && msg.verdict?.sourceLabel ? (
                          <AppText
                            variant="secondary"
                            color={COLORS.textLight}
                            style={styles.justified}
                          >
                            {`${t.chatSourceCitation}: ${msg.verdict.sourceLabel}`}
                          </AppText>
                        ) : null}

                        {msg.verdict ? <VerdictCard verdict={msg.verdict} /> : null}
                      </Col>
                    </FrostedCard>
                  );
                })
              )}

              {pending ? (
                <View
                  testID="typing-indicator"
                  accessible
                  accessibilityRole="progressbar"
                  accessibilityLabel={t.titleAssistant}
                  accessibilityState={{ busy: true }}
                  accessibilityLiveRegion="polite"
                  style={styles.typingCard}
                >
                  <TypingIndicator />
                </View>
              ) : null}

              {onRetry ? (
                <View style={styles.retryWrap}>
                  <BtnOutline
                    label={t.retry}
                    icon={<Icon name="refresh" size={16} color="#154d2e" />}
                    onPress={onRetry}
                  />
                </View>
              ) : null}
            </Col>
          </ScrollView>

          {/* 4. Composer Input Bar */}
          <View style={styles.inputBar}>
            <TextInput
              value={draft}
              onChangeText={onChangeDraft}
              placeholder={t.askPlaceholder}
              placeholderTextColor={COLORS.textLight}
              accessibilityLabel={t.askPlaceholder}
              onFocus={() => setComposerFocused(true)}
              onBlur={() => setComposerFocused(false)}
              onSubmitEditing={() => {
                if (canSend) onSend();
              }}
              onKeyPress={e => {
                const native = e.nativeEvent as { key?: string; shiftKey?: boolean };
                if (native.key === 'Enter' && !native.shiftKey) {
                  e.preventDefault?.();
                  if (canSend) onSend();
                }
              }}
              multiline
              style={[styles.field, composerFocused && styles.fieldFocused]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.send}
              accessibilityState={{ disabled: !canSend }}
              disabled={!canSend}
              onPress={() => {
                if (canSend) onSend();
              }}
              style={({ pressed }) => [
                styles.sendTarget,
                pressed && canSend && styles.pressed,
              ]}
            >
              <LinearGradient
                colors={['#c2410c', '#ea580c']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.sendGradient, !canSend && styles.sendDisabled]}
              >
                <Icon name="send" size={18} color="#ffffff" />
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kav: {
    flex: 1,
    backgroundColor: '#f1f5f3',
  },
  body: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  drawerButton: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerNewPill: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerNewPillText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: FONTS.bold,
  },
  bannerGroup: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  scroll: {
    flex: 1,
  },
  messagesContainer: {
    paddingVertical: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  edgeCatcher: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 84,
    width: EDGE_WIDTH,
    userSelect: 'none',
  },
  botCard: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
  },
  typingCard: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(21, 77, 46, 0.14)',
    padding: 12,
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    backgroundColor: '#154d2e',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 4,
  },
  infoBanner: {
    backgroundColor: '#e0f2fe',
    borderRadius: 10,
    padding: SPACING.xs,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  warningBanner: {
    backgroundColor: COLORS.warningSurface,
    borderRadius: 10,
    padding: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  restrictedNotice: {
    backgroundColor: COLORS.warningSurface,
    borderWidth: 1,
    borderColor: COLORS.warning,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
  },
  generalNotice: {
    backgroundColor: COLORS.infoSurface,
    borderWidth: 1,
    borderColor: COLORS.info,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
  },
  rephraseNotice: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.warningSurface,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  suggestionChip: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  verdictCard: {
    marginTop: SPACING.xs,
  },
  evidenceRow: {
    paddingVertical: SPACING.xs,
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  retryWrap: {
    alignSelf: 'flex-start',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SPACING.xs,
    paddingTop: SPACING.xs,
  },
  field: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.text,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FONTS.regular,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
  },
  fieldFocused: {
    borderColor: COLORS.focus,
  },
  sendTarget: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendGradient: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.85,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
