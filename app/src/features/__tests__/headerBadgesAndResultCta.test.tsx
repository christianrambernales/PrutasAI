// app/src/features/__tests__/headerBadgesAndResultCta.test.tsx
import React from 'react';
import { render, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider } from '../../ui';
import { HomeScreen } from '../home/HomeScreen';
import { ChatScreen } from '../chat/ChatScreen';
import { CaptureScreen } from '../capture/CaptureScreen';
import { ResultScreen } from '../result/ResultScreen';
import { CaptureResultScreen } from '../result/CaptureResultScreen';
import { VarietyInfoScreen } from '../varietyInfo/VarietyInfoScreen';
import { ClimateScreen } from '../climate/ClimateScreen';

const wrap = (ui: React.ReactElement) => (
  <SafeAreaProvider
    initialMetrics={{
      frame: { x: 0, y: 0, width: 390, height: 844 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    }}
  >
    <LanguageProvider language="EN">{ui}</LanguageProvider>
  </SafeAreaProvider>
);

describe('Header badge cleanup & exact Result CTA wording', () => {
  it('omits header status badges on Home, Chat, Camera, Result, Encyclopedia, and Climate', async () => {
    const home = await render(
      wrap(
        <HomeScreen
          fruits={[]}
          recentScans={[]}
          onScan={jest.fn()}
          onOpenFruit={jest.fn()}
          onOpenScan={jest.fn()}
          onOpenSettings={jest.fn()}
          onOpenClimate={jest.fn()}
          onViewAllScans={jest.fn()}
        />,
      ),
    );
    expect(within(home.getByTestId('home-green-top-cell')).queryByText(/Local|Offline/i)).toBeNull();

    const chat = await render(
      wrap(
        <ChatScreen
          messages={[]}
          suggestions={[]}
          curatedWording={false}
          draft=""
          onChangeDraft={jest.fn()}
          onSend={jest.fn()}
          onSuggestion={jest.fn()}
        />,
      ),
    );
    expect(chat.queryByTestId('chat-mode-badge')).toBeNull();

    const cam = await render(wrap(<CaptureScreen onClose={jest.fn()} onCapture={jest.fn()} />));
    expect(cam.queryByTestId('camera-on-device-pill')).toBeNull();

    const enc = await render(wrap(<VarietyInfoScreen selectedCrop="mango" />));
    expect(within(enc.getByTestId('variety-info-top-cell')).queryByText(/Curated Local DB/i)).toBeNull();

    const clim = await render(
      wrap(
        <ClimateScreen
          hasLocation
          climate={{
            place: 'Digos City',
            coordsLabel: '6.75, 125.35',
            freshness: 'live',
            freshnessLabel: 'Live · Fresh',
            temperatureC: 28,
            condition: 'Clear',
            feelsLikeLabel: '30°C',
            humidityPct: 75,
            rainTodayMm: 2,
            elevationM: 112,
          }}
        />,
      ),
    );
    expect(within(clim.getByTestId('climate-top-cell')).queryByText(/Live|Fresh/i)).toBeNull();
  });

  it('renders strictly "Ask Assistant About this Result" and keeps guidance expanded on ResultScreen and CaptureResultScreen', async () => {
    const onAsk = jest.fn();
    const res = await render(
      wrap(
        <ResultScreen
          cropKey="mango"
          diseaseKey="anthracnose"
          lesionPercent={24.5}
          onAskAssistant={onAsk}
        />,
      ),
    );
    expect(within(res.getByTestId('result-hero')).queryByText(/On-Device/i)).toBeNull();
    expect(res.getByRole('button', { name: 'Ask Assistant About this Result' })).toBeTruthy();
    expect(res.getByText('Cause')).toBeTruthy();
    expect(res.getByText('Prevention')).toBeTruthy();

    const capRes = await render(
      wrap(<CaptureResultScreen photoUri="file:///mango.jpg" onAskAssistant={onAsk} />),
    );
    expect(within(capRes.getByTestId('capture-result-top-cell')).queryByText(/On-Device/i)).toBeNull();
    expect(capRes.getByRole('button', { name: 'Ask Assistant About this Result' })).toBeTruthy();
  });
});
