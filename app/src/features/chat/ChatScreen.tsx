import React, { useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
  type GestureResponderHandlers,
} from 'react-native';
import {
  AppText,
  Badge,
  type BadgeVariant,
  Button,
  Card,
  Col,
  COLORS,
  Divider,
  type EvidenceStatus,
  Header,
  Icon,
  IconButton,
  RADIUS,
  Row,
  Screen,
  SPACING,
  useLanguage,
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

function evidenceBadgeVariant(status: EvidenceStatus): BadgeVariant {
  switch (status) {
    case 'optimal':
      return 'healthy';
    case 'tolerated':
      return 'mild';
    case 'outside':
      return 'severe';
    default:
      return 'neutral';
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
    <Card style={styles.verdictCard}>
      <Col gap={SPACING.sm}>
        <Col gap={2}>
          <AppText variant="bodySemi" color={COLORS.warningText}>
            {verdict.headline}
          </AppText>
          <AppText variant="secondary" color={COLORS.textSecondary}>
            {verdict.fruitName}
          </AppText>
        </Col>

        <AppText testID="suitability-provisional-warning" variant="secondary" color={COLORS.warningText}>
          {verdict.provisional !== false ? t.climateProvisionalWarning : t.climateNoCropRequirements}
        </AppText>

        {(verdict.missingFields?.length ?? 0) > 0 ? (
          <AppText variant="secondary" color={COLORS.warningText}>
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
                <Badge
                  variant={evidenceBadgeVariant(ev.status)}
                  label={evidenceStatusLabel(ev.status, t)}
                />
              </Row>
            </Col>
          ))}
        </Col>

        <Divider />

        <Col gap={SPACING.xs}>
          <AppText variant="secondary" color={COLORS.textSecondary}>
            {verdict.evidenceFetchedAt != null
              ? verdict.evidenceCached
                ? t.climateCachedEvidence(new Date(verdict.evidenceFetchedAt).toISOString().slice(0, 10))
                : t.climateEvidenceUpdated(new Date(verdict.evidenceFetchedAt).toISOString().slice(0, 10))
              : t.climateEvidenceDateUnavailable}
          </AppText>
          <AppText variant="secondary" color={COLORS.textSecondary}>
            {verdict.evidencePeriod
              ? t.climateEvidencePeriod(verdict.evidencePeriod.fromYear, verdict.evidencePeriod.toYear)
              : t.climateEvidencePeriodUnavailable}
          </AppText>
          <AppText variant="secondary" color={COLORS.textSecondary}>
            {verdict.evidenceSource
              ? t.climateHistoricalSource(verdict.evidenceSource)
              : t.climateEvidenceSourceUnavailable}
          </AppText>
        </Col>

        <AppText variant="secondary" color={COLORS.textLight}>
          {verdict.basisLabel}
        </AppText>
        <AppText variant="secondary" color={COLORS.textLight}>
          {verdict.sourceLabel}
        </AppText>
      </Col>
    </Card>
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
  const language = useLanguage();
  const isFil = language === 'FIL';
  const scrollRef = useRef<ScrollView>(null);
  const [composerFocused, setComposerFocused] = useState(false);
  const [focusedChip, setFocusedChip] = useState<string | null>(null);

  const canSend = !pending && draft.trim().length > 0;
  const greetingText = isFil
    ? 'Magandang araw! Ako ang iyong offline agro-assistant para sa Mangga, Saging, at Papaya. Paano kita matutulungan sa iyong pananim?'
    : 'Good day! I am your offline agro-decision support assistant for Mango, Banana, and Papaya. How can I help your crops today?';

  return (
    <Screen testID="chat-screen" style={style}>
      <Header
        title={activeTitle ?? t.titleAssistant}
        right={
          openConversations || newConversation ? (
            <Row gap={SPACING.xs} align="center">
              {openConversations ? (
                <IconButton
                  icon="menu"
                  accessibilityLabel={t.chatConversations}
                  onPress={openConversations}
                  size={48}
                />
              ) : null}
              {newConversation ? (
                <Button
                  label={`+ ${t.newConversation}`}
                  variant="ghost"
                  onPress={newConversation}
                  accessibilityLabel={t.newConversation}
                />
              ) : null}
            </Row>
          ) : undefined
        }
      />

      <View style={styles.body} {...(edgeSwipeHandlers ?? {})}>
        {edgeSwipeHandlers ? <View style={styles.edgeCatcher} pointerEvents="box-none" /> : null}

        {/* Mode Badge + PII + Chemical Safety Notices */}
        <Col gap={SPACING.xs} style={styles.bannerGroup}>
          <Row justify="space-between" align="center" wrap gap={SPACING.xs}>
            <Badge
              variant={curatedWording ? 'info' : 'healthy'}
              icon={curatedWording ? 'wifiOff' : 'sparkle'}
              label={curatedWording ? t.chatModeOffline : t.chatModeOnline}
              testID="chat-mode-badge"
            />
          </Row>
          <Row gap={SPACING.xs} align="center" style={styles.infoBanner}>
            <Icon name="info" size={16} color={COLORS.info} />
            <AppText variant="secondary" color={COLORS.text} style={styles.flexText}>
              {t.chatDecisionSupportBanner}
            </AppText>
          </Row>
          <Row gap={SPACING.xs} align="center" style={styles.warningBanner}>
            <Icon name="warning" size={16} color={COLORS.warningText} />
            <AppText variant="secondary" color={COLORS.warningText} style={styles.flexText}>
              {t.chatPrivacyWarning}
            </AppText>
          </Row>
        </Col>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.messagesContainer}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          <Col gap={SPACING.sm}>
            {messages.length === 0 ? (
              <Col gap={SPACING.sm}>
                <Card style={styles.botCard}>
                  <Col gap={SPACING.xs}>
                    <AppText variant="secondarySemi" color={COLORS.primary}>
                      {`🌾 ${t.assistantBotName}`}
                    </AppText>
                    <AppText variant="body" color={COLORS.text}>
                      {greetingText}
                    </AppText>
                  </Col>
                </Card>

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
                        <AppText variant="secondary" color={COLORS.primary}>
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
                      <AppText variant="body" color={COLORS.surface}>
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
                      <AppText variant="secondary" color={COLORS.warningText}>
                        {msg.text}
                      </AppText>
                    </View>
                  );
                }

                return (
                  <Card key={msg.id} style={styles.botCard}>
                    <Col gap={SPACING.xs}>
                      {msg.kind === 'restricted' ? (
                        <View style={styles.restrictedNotice}>
                          <Col gap={2}>
                            <AppText variant="secondarySemi" color={COLORS.warningText}>
                              {t.restrictedGuidance}
                            </AppText>
                            <AppText variant="secondary" color={COLORS.warningText}>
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
                            <AppText variant="secondary" color={COLORS.textSecondary}>
                              {t.notFromKnowledgeBase}
                            </AppText>
                          </Col>
                        </View>
                      ) : null}

                      <AppText variant="body" color={COLORS.text}>
                        {msg.text}
                      </AppText>

                      {msg.kind === 'grounded' && msg.verdict?.sourceLabel ? (
                        <AppText variant="secondary" color={COLORS.textLight}>
                          {`${t.chatSourceCitation}: ${msg.verdict.sourceLabel}`}
                        </AppText>
                      ) : null}

                      {msg.verdict ? <VerdictCard verdict={msg.verdict} /> : null}
                    </Col>
                  </Card>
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
                style={styles.botCard}
              >
                <TypingIndicator />
              </View>
            ) : null}

            {onRetry ? (
              <View style={styles.retryWrap}>
                <Button
                  label={t.retry}
                  variant="ghost"
                  icon="refresh"
                  onPress={onRetry}
                />
              </View>
            ) : null}
          </Col>
        </ScrollView>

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
              styles.sendButton,
              !canSend && styles.sendDisabled,
              pressed && canSend && styles.pressed,
            ]}
          >
            <Icon name="send" size={20} color={COLORS.surface} />
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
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
  },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '86%',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    borderBottomLeftRadius: RADIUS.lg,
    borderBottomRightRadius: 4,
  },
  infoBanner: {
    backgroundColor: COLORS.infoSurface,
    borderRadius: RADIUS.sm,
    padding: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.info,
  },
  warningBanner: {
    backgroundColor: COLORS.warningSurface,
    borderRadius: RADIUS.sm,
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
    backgroundColor: COLORS.primarySurface,
    borderWidth: 1,
    borderColor: COLORS.leafBorder,
  },
  verdictCard: {
    marginTop: SPACING.xs,
    backgroundColor: COLORS.fieldParchment,
  },
  evidenceRow: {
    paddingVertical: SPACING.xs,
  },
  flexText: {
    flex: 1,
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
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.text,
    fontSize: 16,
    lineHeight: 22,
    borderWidth: 1.5,
    borderColor: COLORS.leafBorder,
  },
  fieldFocused: {
    borderColor: COLORS.focus,
  },
  sendButton: {
    width: 48,
    height: 48,
    minWidth: 48,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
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
