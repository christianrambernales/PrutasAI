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
      accent: 'forest',
      title: t.privacyPhotosOnDeviceTitle,
      body: t.privacyPhotosOnDeviceBody,
    },
    {
      key: 'location',
      icon: 'pin',
      accent: 'forest',
      title: t.privacyLocationCoarseTitle,
      body: t.privacyLocationCoarseBody,
    },
    {
      key: 'sync',
      icon: 'cloud',
      accent: 'info',
      title: t.privacyAccountSyncTitle,
      body: t.privacyAccountSyncBody,
    },
    {
      key: 'assistant',
      icon: 'chat',
      accent: 'info',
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
                label={t.goBack}
                accessibilityLabel={t.goBack}
                textColor="#ffffff"
                onPress={onBack}
                style={styles.backBtn}
              />
            ) : undefined
          }
        />

        {items.map(item => (
          <FrostedCard key={item.key} accentBorder={item.accent} style={styles.card}>
            <Row gap={SPACING.md} align="flex-start">
              <View style={styles.iconBox}>
                <Icon name={item.icon} size={22} color="#154d2e" />
              </View>
              <Col style={styles.copyCol} gap={4}>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                  {item.title}
                </Text>
                <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
                  {item.body}
                </AppText>
              </Col>
            </Row>
          </FrostedCard>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#f1f5f3',
  },
  container: {
    flexGrow: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  backBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  card: {
    gap: 8,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#eaf4ed',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  copyCol: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
    color: '#154d2e',
  },
  justified: {
    textAlign: 'justify',
  },
});
