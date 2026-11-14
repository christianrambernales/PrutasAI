import React from 'react';
import renderer, { act, ReactTestRenderer } from 'react-test-renderer';
import { BackHandler } from 'react-native';
import { AppNavigator } from '../../../navigation/AppNavigator';
import { seedStoredScans } from '../../../testing/appDatabase';
import { findPressable } from '../../../testing/interaction';
import { ExpoPhotoStore } from '../../../core/files/expoPhotoStore';
import { BottomNav } from '../../../ui';

jest.mock('../CameraCapture', () => {
  const React = require('react');
  const { Pressable, Text, View } = require('react-native');
  return {
    CameraCapture: ({
      onCaptured,
      onSaveScan,
      onClose,
      scanState,
    }: {
      onCaptured: (uri: string) => Promise<void>;
      onSaveScan?: () => Promise<void>;
      onClose: () => void;
      scanState?: { phase: string; stagedUri: string | null };
    }) =>
      React.createElement(
        View,
        null,
        React.createElement(Text, null, `phase:${scanState?.phase ?? 'none'}`),
        React.createElement(
          Pressable,
          { accessibilityLabel: 'Mock shutter', onPress: () => onCaptured('file:///staged.jpg') },
          React.createElement(Text, null, 'Mock shutter'),
        ),
        React.createElement(
          Pressable,
          { accessibilityLabel: 'Mock save', onPress: () => onSaveScan?.() },
          React.createElement(Text, null, 'Mock save'),
        ),
        React.createElement(
          Pressable,
          { accessibilityLabel: 'Mock close', onPress: onClose },
          React.createElement(Text, null, 'Mock close'),
        ),
      ),
  };
});

describe('AppNavigator capture hardware back and post-save reset', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('hardware Back in review phase calls retake and cleans staged photo before popping capture', async () => {
    const db = seedStoredScans();
    const initialCount = db.all('SELECT id FROM scan').length;
    const copySpy = jest
      .spyOn(ExpoPhotoStore.prototype, 'copyToOwned')
      .mockResolvedValue('file:///owned/staged.jpg');
    const deleteSpy = jest
      .spyOn(ExpoPhotoStore.prototype, 'deleteOwned')
      .mockResolvedValue(undefined);

    let hardwareBack: (() => boolean | null | undefined) | undefined;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, callback) => {
      hardwareBack = callback;
      return { remove: jest.fn() } as never;
    });

    let tree!: ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<AppNavigator db={db} />);
    });

    act(() => {
      tree.root.findAll((node) => node.type === BottomNav)[0].props.onScan();
    });
    await act(async () => {
      await findPressable(tree, 'Mock shutter').props.onPress();
    });

    expect(copySpy).toHaveBeenCalledWith('file:///staged.jpg');
    expect(tree.root.findAll((node) => node.children?.[0] === 'phase:no-model')).not.toHaveLength(0);

    // First hardware back from staged review returns to viewfinder & deletes staged photo
    await act(async () => {
      hardwareBack?.();
    });
    expect(deleteSpy).toHaveBeenCalledWith('file:///owned/staged.jpg');
    expect(tree.root.findAll((node) => node.children?.[0] === 'phase:capturing')).not.toHaveLength(0);

    // Second hardware back from capturing pops the capture route
    act(() => {
      hardwareBack?.();
    });
    expect(tree.root.findAll((node) => node.type === BottomNav)).not.toHaveLength(0);
    expect(db.all('SELECT id FROM scan')).toHaveLength(initialCount);
  });

  test('post-save capture resets scanState so opening Scan again starts at capturing', async () => {
    const db = seedStoredScans();
    jest
      .spyOn(ExpoPhotoStore.prototype, 'copyToOwned')
      .mockResolvedValue('file:///owned/saved-once.jpg');
    const deleteSpy = jest
      .spyOn(ExpoPhotoStore.prototype, 'deleteOwned')
      .mockResolvedValue(undefined);

    let tree!: ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<AppNavigator db={db} />);
    });

    act(() => {
      tree.root.findAll((node) => node.type === BottomNav)[0].props.onScan();
    });
    await act(async () => {
      await findPressable(tree, 'Mock shutter').props.onPress();
    });
    await act(async () => {
      await findPressable(tree, 'Mock save').props.onPress();
    });

    // Save navigated to captureResult; now open Scan again
    act(() => {
      tree.root.findAll((node) => node.type === BottomNav)[0].props.onScan();
    });
    expect(tree.root.findAll((node) => node.children?.[0] === 'phase:capturing')).not.toHaveLength(0);

    // Explicitly closing from review discards staged photo and leaves capture in one tap
    await act(async () => {
      await findPressable(tree, 'Mock shutter').props.onPress();
    });
    await act(async () => {
      findPressable(tree, 'Mock close').props.onPress();
    });
    expect(deleteSpy).toHaveBeenCalledWith('file:///owned/saved-once.jpg');
    expect(tree.root.findAll((node) => node.type === BottomNav)).not.toHaveLength(0);
  });
});
