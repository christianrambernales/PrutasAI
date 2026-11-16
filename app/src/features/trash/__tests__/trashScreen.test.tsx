import React from 'react';
import { StyleSheet, Text } from 'react-native';
import renderer, { act, ReactTestRenderer } from 'react-test-renderer';
import { TrashScreen } from '../TrashScreen';
import { press, pressAsync, textOf } from '../../../testing/interaction';
import { LanguageProvider, strings, type Language } from '../../../ui';
import { RouteBody } from '../../../navigation/render/routes';
import { makeShell } from '../../../testing/shellFixture';
import type { ScanSummary } from '../../viewModels';

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

const TRASHED_CONVERSATIONS = [
  {
    uuid: 't1',
    title: 'Old chat',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    deletedAt: '2026-08-20T00:00:00.000Z',
  },
  {
    uuid: 't2',
    title: 'Another chat',
    createdAt: '2026-08-05T00:00:00.000Z',
    updatedAt: '2026-08-05T00:00:00.000Z',
    deletedAt: '2026-08-25T00:00:00.000Z',
  },
];

const TRASHED_SCANS: ScanSummary[] = [
  {
    id: 'scan-trash-1',
    fruitKey: 'mango',
    emoji: '',
    title: 'Mango',
    status: 'undetermined',
    detail: 'No disease model',
    timeLabel: 'Aug 22',
    deletedAt: '2026-08-22T00:00:00.000Z',
  },
];

function render(props: Partial<React.ComponentProps<typeof TrashScreen>> = {}, language: Language = 'EN') {
  const defaults: React.ComponentProps<typeof TrashScreen> = {
    conversations: TRASHED_CONVERSATIONS,
    scans: [],
    onRestore: jest.fn(),
    onDeleteForever: jest.fn(),
    onRestoreScan: jest.fn(),
    onDeleteScanForever: jest.fn(),
    now: () => new Date('2026-08-30T00:00:00.000Z'),
  };
  let tree!: ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <LanguageProvider language={language}>
        <TrashScreen {...defaults} {...props} />
      </LanguageProvider>,
    );
  });
  return { tree, props: { ...defaults, ...props } };
}

test('empty trash shows the empty message and 15-day retention notice', () => {
  const t = strings('EN');
  const { tree } = render({ conversations: [], scans: [] });
  const text = textOf(tree.root);
  expect(text).toContain(t.trashEmpty);
  expect(text).toContain(t.trashRetentionNotice);
  expect(EMOJI_PATTERN.test(JSON.stringify(tree.toJSON()))).toBe(false);
  const noticeNodes = tree.root.findAll(
    node => node.type === Text && node.props.children === t.trashRetentionNotice,
  );
  expect(noticeNodes.length).toBeGreaterThanOrEqual(1);
  expect(StyleSheet.flatten(noticeNodes[0].props.style).textAlign).toBe('justify');
});

test('lists trashed conversations and trashed scans with 15-day countdown', () => {
  const t = strings('EN');
  const { tree } = render({ scans: TRASHED_SCANS });
  const text = textOf(tree.root);
  expect(text).toContain(t.trashChatsSection);
  expect(text).toContain(t.trashScansSection);
  expect(text).toContain('Old chat');
  expect(text).toContain('Another chat');
  expect(text).toContain('Mango');
  expect(text).toContain('5 days left');
  expect(text).toContain('10 days left');
  expect(text).toContain('7 days left');
});

test('a conversation or scan row can be restored directly', async () => {
  const onRestore = jest.fn();
  const onRestoreScan = jest.fn();
  const { tree } = render({ scans: TRASHED_SCANS, onRestore, onRestoreScan });

  await pressAsync(tree, 'Restore Old chat');
  expect(onRestore).toHaveBeenCalledWith(['t1']);

  await pressAsync(tree, 'Restore Mango');
  expect(onRestoreScan).toHaveBeenCalledWith(['scan-trash-1']);
});

test('delete forever opens an in-app confirmation Dialog before permanent purge', async () => {
  const t = strings('EN');
  const onDeleteForever = jest.fn().mockResolvedValue(undefined);
  const onDeleteScanForever = jest.fn().mockResolvedValue(undefined);
  const { tree } = render({
    scans: TRASHED_SCANS,
    onDeleteForever,
    onDeleteScanForever,
  });

  press(tree, `${t.deleteForever} Mango`);
  expect(onDeleteScanForever).not.toHaveBeenCalled();
  expect(textOf(tree.root)).toContain(t.deleteForever);
  expect(textOf(tree.root)).toContain(`Mango: ${t.trashDeleteConfirmBody}`);

  await pressAsync(tree, t.deleteForever);
  expect(onDeleteScanForever).toHaveBeenCalledWith(['scan-trash-1']);
});

test('failed restore shows safe error and offers Retry on that row', async () => {
  const onRestore = jest.fn().mockRejectedValue(new Error('database path must stay private'));
  const { tree } = render({ onRestore });
  await pressAsync(tree, 'Restore Old chat');

  const text = textOf(tree.root);
  expect(text).toContain('Old chat');
  expect(text).toContain('We could not complete that action');
  expect(text).toContain('Try again');
  expect(text).not.toContain('database path must stay private');

  await pressAsync(tree, 'Try again');
  expect(onRestore).toHaveBeenCalledTimes(2);
  expect(onRestore).toHaveBeenNthCalledWith(2, ['t1']);
});

test.each<Language>(['EN', 'FIL'])('renders bilingual Trash copy and back action (%s)', language => {
  const t = strings(language);
  const onBack = jest.fn();
  const { tree } = render({ onBack }, language);
  const text = textOf(tree.root);

  expect(text).toContain(t.titleTrash);
  expect(text).toContain(t.trashRetentionNotice);
  expect(text).toContain(t.restore);

  press(tree, t.goBack);
  expect(onBack).toHaveBeenCalledTimes(1);
});

describe('TrashScreen via RouteBody', () => {
  test('renders both trashed chats and scans and wires Restore + Back', () => {
    const base = makeShell();
    const shell = {
      ...base,
      data: {
        ...base.data,
        trashedConversations: TRASHED_CONVERSATIONS,
        trashedScans: TRASHED_SCANS,
      },
    };
    let tree!: ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <LanguageProvider language="EN">
          <RouteBody shell={shell} route={{ name: 'trash' }} />
        </LanguageProvider>,
      );
    });

    const text = textOf(tree.root);
    expect(text).toContain('Old chat');
    expect(text).toContain('Mango');
    expect(text).toContain(shell.t.restore);

    press(tree, shell.t.goBack);
    expect(shell.nav.back).toHaveBeenCalledTimes(1);
  });
});
