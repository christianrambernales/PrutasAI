import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText,
  Card,
  Col,
  COLORS,
  Header,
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
  title: string;
  body: string;
}

export function PrivacyScreen({ onBack }: PrivacyScreenProps) {
  const t = useT();

  const items: PrivacyItem[] = [
    {
      key: 'photos',
      icon: 'camera',
      title: t.privacyPhotosOnDeviceTitle,
      body: t.privacyPhotosOnDeviceBody,
    },
    {
      key: 'location',
      icon: 'pin',
      title: t.privacyLocationCoarseTitle,
      body: t.privacyLocationCoarseBody,
    },
    {
      key: 'sync',
      icon: 'cloud',
      title: t.privacyAccountSyncTitle,
      body: t.privacyAccountSyncBody,
    },
    {
      key: 'assistant',
      icon: 'chat',
      title: t.privacyAssistantOnlineTitle,
      body: t.privacyAssistantOnlineBody,
    },
    {
      key: 'trash',
      icon: 'trash',
      title: t.titleTrash,
      body: t.trashRetentionNotice,
    },
  ];

  return (
    <Screen testID="privacy-screen">
      <Header
        title={t.privacyScreenTitle}
        onBack={onBack}
        backLabel={t.goBack}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <Col gap={SPACING.md}>
          {items.map(item => (
            <Card key={item.key}>
              <Row gap={SPACING.md} align="flex-start">
                <View style={styles.iconBox}>
                  <Icon name={item.icon} size={22} color={COLORS.primary} />
                </View>
                <Col style={styles.copyCol} gap={4}>
                  <AppText variant="bodySemi" accessibilityRole="header">
                    {item.title}
                  </AppText>
                  <AppText variant="secondary" color={COLORS.textSecondary}>
                    {item.body}
                  </AppText>
                </Col>
              </Row>
            </Card>
          ))}
        </Col>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    padding: SPACING.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyCol: {
    flex: 1,
  },
});
