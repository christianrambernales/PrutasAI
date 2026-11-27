import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppText,
  BtnSubtle,
  Col,
  COLORS,
  FONTS,
  FrostedCard,
  type FrostedCardAccent,
  GreenTopCell,
  Icon,
  type IconName,
  Row,
  Screen,
  SPACING,
  useT,
} from '../../ui';

export interface PrivacyScreenProps {
  onBack?: () => void;
}

interface PrivacyItem {
  key: string;
  icon: IconName;
  accent: FrostedCardAccent;
  title: string;
  body: string;
}

export function PrivacyScreen({ onBack }: PrivacyScreenProps) {
  const t = useT();

  const items: PrivacyItem[] = [
    {
      key: 'photos',
      icon: 'camera',
      accent: 'healthy',
      title: t.privacyPhotosOnDeviceTitle,
      body: t.privacyPhotosOnDeviceBody,
    },
    {
      key: 'location',
      icon: 'pin',
      accent: 'info',
      title: t.privacyLocationCoarseTitle,
      body: t.privacyLocationCoarseBody,
    },
    {
      key: 'sync',
      icon: 'cloud',
      accent: 'forest',
      title: t.privacyAccountSyncTitle,
      body: t.privacyAccountSyncBody,
    },
    {
      key: 'assistant',
      icon: 'chat',
      accent: 'orange',
      title: t.privacyAssistantOnlineTitle,
      body: t.privacyAssistantOnlineBody,
    },
    {
      key: 'trash',
      icon: 'trash',
      accent: 'amber',
      title: t.titleTrash,
      body: t.trashRetentionNotice,
    },
  ];

  return (
    <Screen testID="privacy-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="privacy-top-cell"
          title={t.privacyScreenTitle}
          subtitle={t.offlineBanner}
          rightAction={
            onBack ? (
              <BtnSubtle
                onDark
                icon={<Icon name="chevronLeft" size={14} color="#ffffff" />}
                label={t.goBack}
                accessibilityLabel={t.goBack}
                onPress={onBack}
              />
            ) : undefined
          }
        />

        {items.map((item, idx) => (
          <FrostedCard
            key={item.key}
            accentBorder={item.accent}
            style={styles.card}
          >
            <Col style={styles.copyCol} gap={4}>
              <Row align="center" gap={4}>
                <Text style={styles.cardNumber}>{`${idx + 1}.`}</Text>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                  {item.title}
                </Text>
              </Row>
              <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                {item.body}
              </AppText>
            </Col>
          </FrostedCard>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flexGrow: 1,
    padding: 14,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  card: {
    gap: 4,
  },
  copyCol: {
    flex: 1,
  },
  cardNumber: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  cardTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#0f1d14',
  },
  justified: {
    textAlign: 'justify',
  },
});
