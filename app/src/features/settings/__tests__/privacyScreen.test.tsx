import React from 'react';
import renderer, { act, ReactTestRenderer } from 'react-test-renderer';
import { PrivacyScreen } from '../PrivacyScreen';
import { press, textOf } from '../../../testing/interaction';
import { LanguageProvider, strings } from '../../../ui';

describe('PrivacyScreen', () => {
  it('renders plain-language privacy disclosures in English and Filipino and supports back navigation', () => {
    const tEn = strings('EN');
    const tFil = strings('FIL');
    const onBack = jest.fn();
    let tree!: ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <LanguageProvider language="EN">
          <PrivacyScreen onBack={onBack} />
        </LanguageProvider>,
      );
    });

    const enText = textOf(tree.root);
    expect(enText).toContain(tEn.privacyScreenTitle);
    expect(enText).toContain(tEn.privacyPhotosOnDeviceTitle);
    expect(enText).toContain(tEn.privacyLocationCoarseTitle);
    expect(enText).toContain(tEn.privacyAccountSyncTitle);
    expect(enText).toContain(tEn.privacyAssistantOnlineTitle);
    expect(enText).toContain(tEn.privacyAssistantOnlineBody);
    expect(enText).toMatch(/Gemini/i);
    expect(enText).toMatch(/require an internet connection/i);
    expect(enText).toContain(tEn.trashRetentionNotice);
    expect(enText).not.toMatch(/SQLite|ONNX|TFLite|YOLOv11|MobileNet/i);

    act(() => {
      press(tree, tEn.goBack);
    });
    expect(onBack).toHaveBeenCalledTimes(1);

    let filTree!: ReactTestRenderer;
    act(() => {
      filTree = renderer.create(
        <LanguageProvider language="FIL">
          <PrivacyScreen onBack={onBack} />
        </LanguageProvider>,
      );
    });
    const filText = textOf(filTree.root);
    expect(filText).toContain(tFil.privacyScreenTitle);
    expect(filText).toContain(tFil.privacyAssistantOnlineTitle);
    expect(filText).toContain(tFil.privacyAssistantOnlineBody);
    expect(filText).toMatch(/Gemini/i);
    expect(filText).toMatch(/nangangailangan ng internet/i);
    expect(filText).toContain(tFil.trashRetentionNotice);
  });
});
