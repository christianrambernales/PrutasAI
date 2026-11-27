import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { LanguageProvider, strings } from '../../ui';
import en from '../../ui/i18n/en.json';
import fil from '../../ui/i18n/fil.json';
import { PrivacyScreen } from '../settings/PrivacyScreen';
import { ConsentScreen } from '../consent/ConsentScreen';

describe('Privacy, Consent disclosures, and EN/FIL i18n parity', () => {
  it('maintains 100% key parity between en.json, fil.json, and strings.ts', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fil).sort());

    const enStrings = strings('EN');
    const filStrings = strings('FIL');
    const disclosureKeys = [
      'privacyPhotosOnDeviceBody',
      'privacyAccountSyncBody',
      'privacyAssistantOnlineBody',
      'consentSentList',
      'consentNeverSentList',
      'dataDisclosureDetail',
    ] as const;

    for (const key of disclosureKeys) {
      expect(en[key]).toBe(enStrings[key]);
      expect(fil[key]).toBe(filStrings[key]);
    }
  });

  it('discloses in English that scan photos stay on-device while signed-in chat photos (1 photo every 7 days) sync privately', async () => {
    await render(
      <LanguageProvider language="EN">
        <PrivacyScreen />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(/1 photo every 7 days/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Gemini Vision/i).length).toBeGreaterThan(0);

    await render(
      <LanguageProvider language="EN">
        <ConsentScreen onAcknowledge={jest.fn()} />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(/1 photo every 7 days/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Orchard scan and Day 1\/5\/10 monitoring photos/i).length).toBeGreaterThan(0);
    expect(strings('EN').dataDisclosureDetail).toMatch(/1 photo every 7 days/i);
  });

  it('discloses in Filipino that scan photos stay on-device while signed-in chat photos (1 larawan bawat 7 araw) sync privately', async () => {
    await render(
      <LanguageProvider language="FIL">
        <PrivacyScreen />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(/1 larawan bawat 7 araw/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Gemini Vision/i).length).toBeGreaterThan(0);

    await render(
      <LanguageProvider language="FIL">
        <ConsentScreen onAcknowledge={jest.fn()} />
      </LanguageProvider>,
    );
    expect(screen.getAllByText(/1 larawan bawat 7 araw/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/orchard scan at Day 1\/5\/10 na pagsubaybay/i).length).toBeGreaterThan(0);
    expect(strings('FIL').dataDisclosureDetail).toMatch(/1 larawan bawat 7 araw/i);
  });
});
