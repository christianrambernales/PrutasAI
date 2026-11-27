import React from 'react';
import renderer, { act, ReactTestRenderer } from 'react-test-renderer';
import { RecordsScreen } from '../RecordsScreen';
import { press, pressAsync, textOf } from '../../../testing/interaction';
import { LanguageProvider, strings } from '../../../ui';
import type { ScanGroup } from '../../viewModels';

const SAMPLE_GROUPS: ScanGroup[] = [
  {
    label: 'Today',
    scans: [
      {
        id: 'scan-mango-1',
        fruitKey: 'mango',
        emoji: '🥭',
        title: 'Mango',
        fruitNameEn: 'Mango',
        fruitNameFil: 'Mangga',
        detail: 'Anthracnose',
        timeLabel: 'Today',
        status: 'mild',
      },
    ],
  },
];

function wrap(node: React.ReactElement) {
  return <LanguageProvider language="EN">{node}</LanguageProvider>;
}

describe('RecordsScreen', () => {
  it('switches between Scan History and Monitoring Sessions via segmented control', () => {
    const t = strings('EN');
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        wrap(
          <RecordsScreen
            historyProps={{
              groups: SAMPLE_GROUPS,
              filters: [
                { key: 'All', label: 'All' },
                { key: 'Mango', label: 'Mango' },
                { key: 'Banana', label: 'Banana' },
                { key: 'Papaya', label: 'Papaya' },
              ],
              activeFilterKey: 'All',
              totalLabel: '1 saved scan',
              query: '',
              onFilter: jest.fn(),
              onChangeQuery: jest.fn(),
              onOpenScan: jest.fn(),
            }}
            monitoringProps={{
              rows: [],
            }}
          />,
        ),
      );
    });

    expect(textOf(tree.root)).toContain('Anthracnose');

    act(() => {
      press(tree, t.recordsSegmentMonitoring);
    });

    expect(textOf(tree.root)).toContain(t.monitoringListEmpty);
  });

  it('prompts an in-app soft-delete dialog and supports undo snackbar on scan history', async () => {
    const t = strings('EN');
    const onDeleteScan = jest.fn().mockResolvedValue(undefined);
    const onUndoDeleteScan = jest.fn().mockResolvedValue(undefined);
    let tree!: ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        wrap(
          <RecordsScreen
            historyProps={{
              groups: SAMPLE_GROUPS,
              filters: [
                { key: 'All', label: 'All' },
                { key: 'Mango', label: 'Mango' },
                { key: 'Banana', label: 'Banana' },
                { key: 'Papaya', label: 'Papaya' },
              ],
              activeFilterKey: 'All',
              totalLabel: '1 saved scan',
              query: '',
              onFilter: jest.fn(),
              onChangeQuery: jest.fn(),
              onOpenScan: jest.fn(),
              onDeleteScan,
              onUndoDeleteScan,
            }}
            monitoringProps={{ rows: [] }}
          />,
        ),
      );
    });

    act(() => {
      press(tree, `${t.delete} Mango`);
    });

    expect(textOf(tree.root)).toContain(t.softDeleteConfirmTitle);

    await pressAsync(tree, t.delete);
    expect(onDeleteScan).toHaveBeenCalledWith('scan-mango-1');
    expect(textOf(tree.root)).toContain(t.movedToTrashNotice);

    await pressAsync(tree, t.undoAction);
    expect(onUndoDeleteScan).toHaveBeenCalledWith('scan-mango-1');
  });
});
