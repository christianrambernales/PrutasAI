import React, { useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
  type GestureResponderHandlers,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AppText,
  BtnOutline,
  BtnSubtle,
  Col,
  COLORS,
  Divider,
  type EvidenceStatus,
  ExpandableSection,
  FONTS,
  FrostedCard,
  GreenTopCell,
  Icon,
  RADIUS,
  Row,
  ScalePressable,
  Screen,
  SPACING,
  StaggeredItem,
  StatusBadge,
  type StatusBadgeVariant,
  useT,
} from '../../ui';
import type { ChatMessage, Suitability } from '../viewModels';
import { EDGE_WIDTH } from './ConversationSidebar';
import { TypingIndicator } from './TypingIndicator';
import type { ChatPhotoGateStatus, StagedChatPhoto } from './useChat';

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
  photoGateStatus?: ChatPhotoGateStatus;
  photoQuotaResetAt?: string | null;
  stagedPhoto?: StagedChatPhoto | null;
  stagedScanSummary?: string | null;
  onCaptureChatPhoto?: () => void;
  onPickChatPhoto?: () => void;
  onClearAttachment?: () => void;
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

function formatQuotaDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10);
}

function gateHintText(
  status: ChatPhotoGateStatus | undefined,
  resetAt: string | null | undefined,
  t: ReturnType<typeof useT>,
): string | null {
  if (!status || status === 'ready') return null;
  if (status === 'offline') return t.chatPhotoOfflineHint;
  if (status === 'signed_out') return t.chatPhotoSignInHint;
  const date = formatQuotaDate(resetAt);
  return date ? `${t.chatPhotoQuotaHint} ${t.chatPhotoQuotaResetLabel(date)}` : t.chatPhotoQuotaHint;
}

function VerdictCard({ verdict }: { verdict: Suitability }) {
  const t = useT();
  return (
    <FrostedCard accentBorder="amber" surfaceColor="#fffbeb" style={styles.verdictCard}>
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
    photoGateStatus,
    photoQuotaResetAt,
    stagedPhoto = null,
    stagedScanSummary = null,
    onCaptureChatPhoto,
    onPickChatPhoto,
    onClearAttachment,
    style,
  } = props;

  const openConversations = onOpenConversations ?? onOpenDrawer;
  const newConversation = onNewConversation ?? onNewChat;

  const t = useT();
  const scrollRef = useRef<ScrollView>(null);
  const [composerFocused, setComposerFocused] = useState(false);
  const [focusedChip, setFocusedChip] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const canSend = !pending && (draft.trim().length > 0 || Boolean(stagedPhoto));
  const photoReady = photoGateStatus === 'ready';
  const gateHint = gateHintText(photoGateStatus, photoQuotaResetAt, t);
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
                <BtnSubtle
                  onDark
                  icon={<Icon name="menu" size={16} color="#ffffff" />}
                  label=""
                  accessibilityLabel={t.chatConversations}
                  onPress={openConversations}
                  style={styles.drawerButton}
                />
              ) : undefined
            }
            rightAction={
              newConversation ? (
                <BtnSubtle
                  onDark
                  label={`+ ${t.newConversation}`}
                  accessibilityLabel={t.newConversation}
                  onPress={newConversation}
                  textStyle={styles.headerNewPillText}
                />
              ) : undefined
            }
          />

          {/* 2. Decision-Support & Privacy Disclosure */}
          <View style={styles.bannerGroup}>
            <FrostedCard accentBorder="info" style={styles.noticeCardCompact}>
              <AppText variant="xsSemi" color="#0369a1">
                {t.chatDecisionSupportBanner}
              </AppText>
              <AppText variant="xs" color="#0369a1">
                {t.chatPrivacyWarning}
              </AppText>
            </FrostedCard>
          </View>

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
                      <AppText variant="secondarySemi" color="#154d2e">
                        {t.assistantBotName}
                      </AppText>
                      <AppText variant="body" color={COLORS.text}>
                        {greetingText}
                      </AppText>
                    </Col>
                  </FrostedCard>

                  {suggestions.length > 0 ? (
                    <Row gap={SPACING.xs} wrap>
                      {suggestions.map(item => (
                        <ScalePressable
                          key={item}
                          scaleTo={0.95}
                          accessibilityRole="button"
                          accessibilityLabel={item}
                          onPress={() => onSuggestion(item)}
                          onFocus={() => setFocusedChip(item)}
                          onBlur={() => setFocusedChip(cur => (cur === item ? null : cur))}
                          style={[
                            styles.suggestionChip,
                            focusedChip === item && styles.focused,
                          ]}
                        >
                          <AppText variant="secondarySemi" color="#154d2e">
                            {item}
                          </AppText>
                        </ScalePressable>
                      ))}
                    </Row>
                  ) : null}
                </Col>
              ) : (
                messages.map((msg, index) => {
                  if (msg.role === 'user') {
                    return (
                      <StaggeredItem key={msg.id} index={0} distance={8}>
                        <View style={styles.userBubble}>
                          <Col gap={SPACING.xs}>
                            {msg.imageUri ? (
                              <Image
                                source={{ uri: msg.imageUri }}
                                resizeMode="cover"
                                accessibilityLabel={msg.scanSummary ?? msg.text}
                                style={styles.messageImage}
                              />
                            ) : null}
                            {msg.scanSummary ? (
                              <AppText variant="xs" color="#d1fae5">
                                {msg.scanSummary}
                              </AppText>
                            ) : null}
                            <AppText variant="body" color="#ffffff">
                              {msg.text}
                            </AppText>
                          </Col>
                        </View>
                      </StaggeredItem>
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

                        {msg.kind === 'general' || msg.kind === 'vision' ? (
                          <View style={styles.generalNotice}>
                            <Col gap={2}>
                              <AppText variant="secondarySemi" color={COLORS.info}>
                                {msg.kind === 'vision' ? t.visionGuidance : t.generalGuidance}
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
                    onPress={onRetry}
                  />
                </View>
              ) : null}
            </Col>
          </ScrollView>

          {/* 4. Staged photo / scan summary / gate hint */}
          <ExpandableSection expanded={Boolean(stagedPhoto || stagedScanSummary)}>
            {stagedPhoto ? (
              <View testID="staged-photo-preview" style={styles.stagedChip}>
                <Image
                  source={{ uri: stagedPhoto.uri }}
                  resizeMode="cover"
                  accessibilityLabel={stagedPhoto.label}
                  style={styles.stagedThumb}
                />
                <AppText
                  variant="secondarySemi"
                  color={COLORS.text}
                  numberOfLines={1}
                  style={styles.flexText}
                >
                  {stagedPhoto.label}
                </AppText>
                {onClearAttachment ? (
                  <Pressable
                    testID="clear-staged-attachment"
                    accessibilityRole="button"
                    accessibilityLabel={t.chatRemoveAttachment}
                    onPress={onClearAttachment}
                    style={styles.clearAttachmentBtn}
                  >
                    <Icon name="close" size={16} color={COLORS.textSecondary} />
                  </Pressable>
                ) : null}
              </View>
            ) : stagedScanSummary ? (
              <View testID="staged-scan-summary" style={styles.stagedChip}>
                <Icon name="records" size={16} color="#154d2e" />
                <AppText
                  variant="secondarySemi"
                  color="#154d2e"
                  numberOfLines={1}
                  style={styles.flexText}
                >
                  {stagedScanSummary}
                </AppText>
                {onClearAttachment ? (
                  <Pressable
                    testID="clear-staged-attachment"
                    accessibilityRole="button"
                    accessibilityLabel={t.chatRemoveAttachment}
                    onPress={onClearAttachment}
                    style={styles.clearAttachmentBtn}
                  >
                    <Icon name="close" size={16} color={COLORS.textSecondary} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </ExpandableSection>

          {gateHint ? (
            <View testID="chat-photo-gate-hint" style={styles.gateHintRow}>
              <Icon name="info" size={14} color={COLORS.textSecondary} />
              <AppText variant="xs" color={COLORS.textSecondary} style={styles.flexText}>
                {gateHint}
              </AppText>
            </View>
          ) : null}

          {/* 5. Composer Input Bar (attach photo + pill input + circular orange send button) */}
          <View style={styles.composerRow}>
            <Pressable
              testID="chat-attach-photo-button"
              accessibilityRole="button"
              accessibilityLabel={t.chatAttachPhoto}
              accessibilityState={{ disabled: pending || !photoReady }}
              disabled={pending || !photoReady}
              onPress={() => {
                if (!pending && photoReady) setPickerOpen(true);
              }}
              style={({ pressed }) => [
                styles.attachTarget,
                (pending || !photoReady) && styles.attachDisabled,
                pressed && photoReady && !pending && styles.pressed,
              ]}
            >
              <Icon
                name="camera"
                size={20}
                color={pending || !photoReady ? COLORS.textLight : '#154d2e'}
              />
            </Pressable>

            <View style={[styles.inputBar, composerFocused && styles.inputBarFocused]}>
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
                style={styles.field}
              />
            </View>
            <ScalePressable
              scaleTo={0.9}
              accessibilityRole="button"
              accessibilityLabel={t.send}
              accessibilityState={{ disabled: !canSend }}
              disabled={!canSend}
              onPress={() => {
                if (canSend) onSend();
              }}
              style={styles.sendTarget}
            >
              <LinearGradient
                colors={['#c2410c', '#ea580c']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.sendGradient, !canSend && styles.sendDisabled]}
              >
                <Icon name="send" size={18} color="#ffffff" />
              </LinearGradient>
            </ScalePressable>
          </View>

          {/* 6. Camera / Gallery Picker Sheet */}
          {pickerOpen ? (
            <View testID="chat-photo-picker-sheet" style={styles.pickerOverlay}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.dismiss}
                style={styles.pickerBackdrop}
                onPress={() => setPickerOpen(false)}
              />
              <StaggeredItem index={0} distance={14} style={styles.pickerSheet}>
                <Col gap={SPACING.sm}>
                  <AppText variant="bodySemi" color={COLORS.text}>
                    {t.chatAttachPhoto}
                  </AppText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.chatTakePhoto}
                    onPress={() => {
                      setPickerOpen(false);
                      onCaptureChatPhoto?.();
                    }}
                    style={({ pressed }) => [styles.pickerOption, pressed && styles.pressed]}
                  >
                    <Row gap={SPACING.sm} align="center">
                      <Icon name="camera" size={20} color="#154d2e" />
                      <AppText variant="bodySemi" color="#154d2e">
                        {t.chatTakePhoto}
                      </AppText>
                    </Row>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.chatChooseFromGallery}
                    onPress={() => {
                      setPickerOpen(false);
                      onPickChatPhoto?.();
                    }}
                    style={({ pressed }) => [styles.pickerOption, pressed && styles.pressed]}
                  >
                    <Row gap={SPACING.sm} align="center">
                      <Icon name="image" size={20} color="#154d2e" />
                      <AppText variant="bodySemi" color="#154d2e">
                        {t.chatChooseFromGallery}
                      </AppText>
                    </Row>
                  </Pressable>
                  <BtnSubtle
                    label={t.dismiss}
                    accessibilityLabel={t.dismiss}
                    onPress={() => setPickerOpen(false)}
                  />
                </Col>
              </StaggeredItem>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kav: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  body: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  drawerButton: {
    marginLeft: -4,
  },
  headerNewPillText: {
    fontSize: 11.5,
  },
  bannerGroup: {
    paddingTop: 8,
    paddingBottom: 2,
  },
  noticeCardCompact: {
    paddingVertical: 8,
    paddingHorizontal: 11,
    gap: 2,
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
  messageImage: {
    width: 180,
    height: 135,
    borderRadius: RADIUS.sm,
    backgroundColor: '#102418',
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
  stagedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 4,
    borderRadius: RADIUS.md,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  stagedThumb: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: '#102418',
  },
  clearAttachmentBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  attachTarget: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
  },
  attachDisabled: {
    opacity: 0.5,
  },
  inputBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    paddingHorizontal: 14,
  },
  inputBarFocused: {
    borderColor: '#154d2e',
  },
  field: {
    flex: 1,
    minHeight: 44,
    maxHeight: 112,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FONTS.regular,
  },
  sendTarget: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendGradient: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: {
    opacity: 0.55,
  },
  pickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 20,
  },
  pickerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  pickerSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pickerOption: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  pressed: {
    opacity: 0.85,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
