import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Header, Screen, SegmentedControl, SPACING, useT } from '../../ui';
import { HistoryScreen, type HistoryScreenProps } from '../history/HistoryScreen';
import {
  MonitoringListScreen,
  type MonitoringListScreenProps,
} from '../monitoring/MonitoringListScreen';

export type RecordsSegment = 'history' | 'monitoring';

export interface RecordsScreenProps {
  initialSegment?: RecordsSegment;
  historyProps: Omit<HistoryScreenProps, 'embedded'>;
  monitoringProps: Omit<MonitoringListScreenProps, 'embedded'>;
}

/**
 * Unified Records tab combining Scan History and Monitoring Sessions behind a
 * single accessible segmented control.
 */
export function RecordsScreen({
  initialSegment = 'history',
  historyProps,
  monitoringProps,
}: RecordsScreenProps) {
  const t = useT();
  const [segment, setSegment] = useState<RecordsSegment>(initialSegment);

  return (
    <Screen testID="records-screen">
      <Header title={t.recordsTitle} />
      <View style={styles.segmentWrap}>
        <SegmentedControl
          options={[
            { value: 'history', label: t.recordsSegmentHistory },
            { value: 'monitoring', label: t.recordsSegmentMonitoring },
          ]}
          value={segment}
          onChange={value => setSegment(value as RecordsSegment)}
          fullWidth
          accessibilityLabel={t.recordsTitle}
          testID="records-segmented-control"
        />
      </View>
      <View style={styles.content}>
        {segment === 'history' ? (
          <HistoryScreen {...historyProps} embedded />
        ) : (
          <MonitoringListScreen {...monitoringProps} embedded />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segmentWrap: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  content: {
    flex: 1,
  },
});
