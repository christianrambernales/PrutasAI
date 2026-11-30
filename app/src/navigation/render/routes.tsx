import React from 'react';
import { CONTENT_VERSION } from '../../core/db/appDatabase';
import { findScan, restoreScan } from '../../core/db/repositories/scans';
import { localizeStoredScan } from '../../features/history/localizeScan';
import { deleteMonitoringSession } from '../../core/db/repositories/monitoring';
import { restoreConversation } from '../../core/db/repositories/conversations';
import { deleteConversationEverywhere, deleteScanEverywhere } from '../../core/sync/purgeTrash';
import { AccountScreen } from '../../features/account/AccountScreen';
import { EmailConfirmationScreen } from '../../features/account/EmailConfirmationScreen';
import { ForgotPasswordScreen } from '../../features/account/ForgotPasswordScreen';
import { LoginScreen } from '../../features/account/LoginScreen';
import { SignUpScreen } from '../../features/account/SignUpScreen';
import { ResetPasswordScreen } from '../../features/account/ResetPasswordScreen';
import { relativeTime } from '../../features/climate/useClimate';
import { LocationPickerScreen } from '../../features/location/LocationPickerScreen';
import { ModelStatusScreen } from '../../features/modelStatus/ModelStatusScreen';
import { MonitoringScreen } from '../../features/monitoring/MonitoringScreen';
import type { MonitoringController } from '../../features/monitoring/useMonitoring';
import { CaptureResultScreen } from '../../features/result/CaptureResultScreen';
import { ResultScreen } from '../../features/result/ResultScreen';
import { PrivacyScreen } from '../../features/settings/PrivacyScreen';
import { SettingsScreen } from '../../features/settings/SettingsScreen';
import { TrashScreen } from '../../features/trash/TrashScreen';
import { VarietyInfoScreen } from '../../features/varietyInfo/VarietyInfoScreen';
import type { FruitSummary } from '../../features/viewModels';
import type { Language } from '../../ui/i18n/strings';
import type { Route } from '../navState';
import type { Shell } from '../shell';
import { ClimateBody, HistoryBody } from './localScreens';

type Strings = Shell['t'];

export function routeTitle(route: Route, t: Strings, fruits: FruitSummary[], language: Language = 'EN'): string {
  switch (route.name) {
    case 'history':
      return t.tabHistory;
    case 'climate':
      return t.tabClimate;
    case 'login':
      return t.signIn;
    case 'forgotPassword':
      return t.forgotPassword;
    case 'capture':
      return t.titleCapture;
    case 'captureResult':
      return t.titleScan;
    case 'result':
      return t.titleResult;
    // Titled from the route so opening Banana does not read "Mango".
    case 'varietyInfo': {
      const fruit = fruits.find(f => f.key === route.fruitKey);
      return fruit ? (language === 'FIL' ? fruit.nameFil : fruit.nameEn) : t.unknownFruit;
    }
    case 'monitoring':
      return t.titleMonitoring;
    case 'settings':
      return t.titleSettings;
    case 'privacy':
      return t.privacyScreenTitle;
    case 'modelStatus':
      return t.aboutTitle;
    case 'locationPicker':
      return t.titleLocationPicker;
    case 'account':
      return t.titleAccount;
    case 'signup':
      return t.titleSignUp;
    case 'resetPassword':
      return t.titleResetPassword;
    case 'trash':
      return t.titleTrash;
  }
}

export function RouteBar(_props: { shell: Shell; route: Route }) {
  return null;
}

export function handleAskAssistantAboutResult(
  shell: Shell,
  params: { photoUri?: string | null; summaryLabel: string },
): void {
  const { t, chat } = shell;
  const { selectTab, notify } = shell.nav;
  const cleanUri = typeof params.photoUri === 'string' && params.photoUri.trim().length > 0
    ? params.photoUri.trim()
    : null;
  const cleanSummary = params.summaryLabel.trim() || t.titleScan;

  selectTab('chat');
  if (chat?.photoGateStatus === 'ready' && cleanUri) {
    chat.stagePhoto?.({
      uri: cleanUri,
      label: cleanSummary,
      scanContext: cleanSummary,
    });
    return;
  }

  chat?.stageScanSummary?.(cleanSummary);
  if (chat?.photoGateStatus === 'offline') {
    notify(t.chatPhotoOfflineHint);
  } else if (chat?.photoGateStatus === 'signed_out') {
    notify(t.chatPhotoSignInHint);
  } else if (chat?.photoGateStatus === 'quota_used') {
    notify(t.chatPhotoQuotaHint);
  } else if (!cleanUri) {
    notify(t.chatResultNoPhotoNotice);
  }
}

export function RouteBody({ shell, route: r, monitoring }: { shell: Shell; route: Route; monitoring?: MonitoringController }) {
  const { t, app, dispatchApp, climate, account } = shell;
  const {
    push, replace, back, notify, selectTab,
    openVariety, setOpenVariety, openCheckpoint, setOpenCheckpoint,
  } = shell.nav;
  const {
    db, fruits, varietiesByFruit, strainsByFruit, sourcesByFruit, diseasesByFruit, allScans,
    trashedConversations, trashedScans, statuses, capability, depth, readyCount, aiAvailable, bumpData, accountScope,
  } = shell.data;

  switch (r.name) {
    case 'history':
      return <HistoryBody shell={shell} />;
    case 'climate':
      return <ClimateBody shell={shell} />;
    case 'captureResult': {
      const record = findScan(db, r.scanId, accountScope);
      const summaryLabel = record ? localizeStoredScan(record, app.language, t).title : t.resultNoModelHeadline;
      return (
        <CaptureResultScreen
          photoUri={r.photoUri}
          view={r.view}
          selectedFruit={record?.fruitKey}
          onRetake={() => replace({ name: 'capture' })}
          onBrowseKnowledge={() => selectTab('home')}
          onBrowseGuidance={() => selectTab('home')}
          onStartMonitoring={() => replace({ name: 'monitoring', sessionId: r.scanId })}
          onAskAssistant={() => handleAskAssistantAboutResult(shell, {
            photoUri: r.photoUri,
            summaryLabel,
          })}
          onOpenDemoResult={() => push({ name: 'result', scanId: 'demo-sample' })}
          onReviewPhoto={() => replace({ name: 'captureResult', scanId: r.scanId, photoUri: r.photoUri, view: 'photo' })}
          onBackToSummary={() => replace({ name: 'captureResult', scanId: r.scanId, photoUri: r.photoUri, view: 'summary' })}
        />
      );
    }
    case 'result': {
      const record = r.scanId === 'demo-sample' ? null : findScan(db, r.scanId, accountScope);
      if (r.analysis) {
        const a = r.analysis;
        return (
          <ResultScreen
            cropKey={a.cropKey ?? record?.fruitKey ?? null}
            diseaseKey={a.diseaseKey}
            cropConfidencePct={a.cropConfidencePct}
            lesionPercent={a.lesionPercent}
            photoUri={a.photoUri}
            gradCamUri={a.gradCamUri}
            bbox={a.bbox}
            boxes={a.boxes ?? null}
            onStartMonitoring={() => replace({ name: 'monitoring', sessionId: r.scanId })}
            onAskAssistant={() => handleAskAssistantAboutResult(shell, {
              photoUri: a.photoUri,
              summaryLabel: a.diseaseKey ?? t.resultHeaderTitle,
            })}
            onBrowseKnowledge={() => selectTab('home')}
            onRetake={() => replace({ name: 'capture' })}
            onBack={() => back()}
          />
        );
      }
      if (r.scanId === 'demo-sample' || !record) {
        return (
          <ResultScreen
            onStartMonitoring={() => selectTab('monitoring')}
            onAskAssistant={() => handleAskAssistantAboutResult(shell, {
              photoUri: null,
              summaryLabel: t.resultNoModelHeadline,
            })}
          />
        );
      }
      const localized = localizeStoredScan(record, app.language, t);
      return (
        <CaptureResultScreen
          photoUri={localized.imageUri ?? ''}
          selectedFruit={record.fruitKey}
          record={{ title: localized.title, detail: localized.detail, timeLabel: localized.timeLabel }}
          onRetake={() => replace({ name: 'capture' })}
          onBrowseKnowledge={() => selectTab('home')}
          onBrowseGuidance={() => selectTab('home')}
          onStartMonitoring={() => replace({ name: 'monitoring', sessionId: r.scanId })}
          onAskAssistant={() => handleAskAssistantAboutResult(shell, {
            photoUri: localized.imageUri ?? null,
            summaryLabel: localized.title,
          })}
          onOpenDemoResult={() => push({ name: 'result', scanId: 'demo-sample' })}
          onReviewPhoto={() => replace({ name: 'captureResult', scanId: r.scanId, photoUri: record.imageUri ?? '', view: 'photo' })}
          onBackToSummary={() => back()}
        />
      );
    }
    case 'varietyInfo': {
      const fruit = fruits.find(f => f.key === r.fruitKey) ?? null;
      return (
        <VarietyInfoScreen
          fruit={fruit}
          selectedCrop={r.fruitKey as 'mango' | 'banana' | 'papaya'}
          modelVarieties={r.fruitKey ? varietiesByFruit[r.fruitKey] ?? [] : []}
          informationOnly={r.fruitKey ? strainsByFruit[r.fruitKey] ?? [] : []}
          diseases={r.fruitKey ? diseasesByFruit[r.fruitKey] ?? [] : []}
          sources={r.fruitKey ? sourcesByFruit[r.fruitKey] ?? [] : []}
          expandedVarietyKey={openVariety}
          onOpenVariety={key => setOpenVariety(current => (current === key ? null : key))}
          onSelectCrop={fruitKey => replace({ name: 'varietyInfo', fruitKey })}
          onScanCrop={() => push({ name: 'capture' })}
          onBackHome={() => selectTab('home')}
          onBack={back}
        />
      );
    }
    case 'monitoring': {
      return (
        <MonitoringScreen
          controller={monitoring}
          expandedCheckpointDay={openCheckpoint}
          onCapturePhoto={day => push({ name: 'capture', target: { type: 'checkpoint', sessionId: r.sessionId, dayNumber: day } })}
          onOpenCheckpoint={day => setOpenCheckpoint(current => (current === day ? null : day))}
          onStartNewCycle={() => replace({ name: 'capture' })}
          onDeleteSession={sessionId => {
            void deleteMonitoringSession(db, sessionId, accountScope).then(ok => {
              if (ok) {
                bumpData();
                back();
              }
            });
          }}
          onBack={back}
        />
      );
    }
    case 'settings':
      return (
        <SettingsScreen
          language={app.language}
          useLocation={app.useLocation}
          savedLocationLabel={climate.savedLocationLabel}
          climateProvider="Open-Meteo · no API key needed"
          normalsFetchedLabel={
            climate.climate.normals
              ? `${climate.climate.normals.fromYear}–${climate.climate.normals.toYear} historical mean · fetched ${relativeTime(climate.climate.historicalFetchedAt)}`
              : 'Not fetched yet'
          }
          aiAssistant={app.aiAssistant}
          aiAssistantDetail={
            !aiAvailable
              ? t.aiAssistantUnset
              : app.aiAssistant
                ? t.aiAssistantOn
                : t.aiAssistantOff
          }
          contentVersion={CONTENT_VERSION}
          modelsLabel={`${t.modelsInstalled(readyCount, statuses.length)} · ${t.modelInferenceUnverified}`}
          historyLabel={`${allScans.length} scans stored on this device`}
          accountLabel={account.account.email ?? t.accountSignedOut}
          onChangeLanguage={lang =>
            dispatchApp({ type: 'setLanguage', language: lang === 'FIL' ? 'FIL' : 'EN' })
          }
          onToggleLocation={() => dispatchApp({ type: 'toggleLocation' })}
          onChangeLocation={() => push({ name: 'locationPicker' })}
          onForgetLocation={() => {
            dispatchApp({ type: 'forgetLocation' });
            notify(t.locationClearedNotice);
          }}
          onRefreshNormals={() => {
            if (!app.savedLocation) {
              notify(t.locationRequiredForNormals);
              return;
            }
            climate.climate.refresh();
            notify(t.refreshingWeatherNotice);
          }}
          onToggleAiAssistant={() => {
            dispatchApp({ type: 'toggleAiAssistant' });
            // Switching on something that cannot work is worth saying out
            // loud; the alternative is a toggle that silently does nothing.
            if (!app.aiAssistant && !aiAvailable) {
              notify(t.aiAssistantUnset);
            }
          }}
          onOpenModels={() => push({ name: 'modelStatus' })}
          onOpenHistory={() => push({ name: 'history' })}
          onOpenAccount={account.openAccount}
          onOpenTrash={() => push({ name: 'trash' })}
          syncMode={account.account.syncMode}
          onSetSyncMode={account.handleChooseMode}
        />
      );
    case 'modelStatus':
      return <ModelStatusScreen language={app.language} onBack={back} />;
    case 'privacy':
      return <PrivacyScreen onBack={back} />;
    case 'locationPicker':
      return (
        <LocationPickerScreen
          current={app.savedLocation}
          onChoose={place => {
            dispatchApp({ type: 'setLocation', location: place });
            back();
          }}
          onCancel={back}
        />
      );
    case 'login':
      return (
        <LoginScreen
          busy={account.account.busy}
          error={account.account.error}
          onSignIn={(email, password) => void account.signIn(email, password)}
          onForgotPassword={() => push({ name: 'forgotPassword' })}
          onCreateAccount={() => push({ name: 'signup' })}
          onContinueOffline={account.continueOffline}
          onCancel={back}
        />
      );
    case 'forgotPassword':
      return (
        <ForgotPasswordScreen
          busy={account.account.busy}
          error={account.account.error}
          message={account.account.resetMessage}
          onSubmit={email => void account.forgotPassword(email)}
          onBack={back}
        />
      );
    case 'account':
      if (account.account.confirmationPendingEmail) {
        return (
          <EmailConfirmationScreen
            email={account.account.confirmationPendingEmail}
            busy={account.account.busy}
            error={account.account.error}
            message={account.account.resetMessage}
            onResend={() => void account.resendConfirmation(account.account.confirmationPendingEmail!)}
            onContinueOffline={account.continueOffline}
            onBackToSignIn={() => replace({ name: 'login' })}
          />
        );
      }
      return (
        <AccountScreen
          email={account.account.email}
          userId={account.account.userId}
          busy={account.account.busy}
          error={account.account.error}
          resetMessage={account.account.resetMessage}
          confirmationPendingEmail={account.account.confirmationPendingEmail}
          onSignIn={(email, password) => void account.signIn(email, password)}
          onForgotPassword={email => void account.forgotPassword(email)}
          onCreateAccount={() => push({ name: 'signup' })}
          onOpenLogin={() => push({ name: 'login' })}
          onSignOut={() => { void account.signOut(); }}
          onResendConfirmation={email => void account.resendConfirmation(email)}
          onContinueOffline={account.continueOffline}
          syncMode={account.account.syncMode}
          unownedClaimPending={account.account.unownedClaimPending}
          onClaimUnowned={() => void account.claimUnowned()}
          onDeclineUnowned={() => void account.declineUnowned()}
          onSetSyncMode={account.handleChooseMode}
          syncCounts={account.account.syncCounts}
          lastSuccessfulSyncAt={account.account.lastSuccessfulSyncAt}
          syncBusy={account.account.syncBusy}
          syncFeedback={account.account.syncFeedback}
          onSyncNow={() => void account.syncNow()}
          onRemoveLocalDeviceCopy={() => void account.removeLocalDeviceCopy()}
          language={app.language}
          savedLocationLabel={climate.savedLocationLabel}
          onChangeLanguage={lang =>
            dispatchApp({ type: 'setLanguage', language: lang === 'FIL' ? 'FIL' : 'EN' })
          }
          onToggleLocation={() => dispatchApp({ type: 'toggleLocation' })}
          onChangeLocation={() => push({ name: 'locationPicker' })}
          onForgetLocation={() => {
            dispatchApp({ type: 'forgetLocation' });
            notify(t.locationClearedNotice);
          }}
          onRefreshNormals={() => {
            if (!app.savedLocation) {
              notify(t.locationRequiredForNormals);
              return;
            }
            climate.climate.refresh();
            notify(t.refreshingWeatherNotice);
          }}
          aiAssistant={app.aiAssistant}
          aiAssistantDetail={
            !aiAvailable
              ? t.aiAssistantUnset
              : app.aiAssistant
                ? t.aiAssistantOn
                : t.aiAssistantOff
          }
          onToggleAiAssistant={() => {
            dispatchApp({ type: 'toggleAiAssistant' });
            if (!app.aiAssistant && !aiAvailable) {
              notify(t.aiAssistantUnset);
            }
          }}
          onOpenModels={() => push({ name: 'modelStatus' })}
          onOpenPrivacy={() => push({ name: 'privacy' })}
          onOpenHistory={() => push({ name: 'history' })}
          onOpenAccount={account.openAccount}
          onOpenTrash={() => push({ name: 'trash' })}
          modelsLabel={`${t.modelsInstalled(readyCount, statuses.length)} · ${t.modelInferenceUnverified}`}
          historyLabel={`${allScans.length} scans stored on this device`}
          accountLabel={account.account.email ?? t.accountSignedOut}
          trashedCount={trashedConversations.length + trashedScans.length}
          contentVersion={CONTENT_VERSION}
        />
      );
    case 'signup':
      return (
        <SignUpScreen
          busy={account.account.busy}
          error={account.account.error}
          confirmationPendingEmail={account.account.confirmationPendingEmail}
          noticeMessage={account.account.resetMessage}
          onSignUp={(email, password) => void account.signUp(email, password)}
          onGoToSignIn={back}
          onResendConfirmation={email => void account.resendConfirmation(email)}
          onContinueOffline={account.continueOffline}
          onCancel={back}
        />
      );
    case 'capture':
      return null;
    case 'resetPassword':
      return (
        <ResetPasswordScreen
          busy={account.account.busy}
          error={account.account.error}
          onSubmitNewPassword={account.setNewPassword}
          onCancel={() => {
            account.clearRecovery();
            back();
          }}
          onDone={back}
        />
      );
    case 'trash':
      return (
        <TrashScreen
          conversations={trashedConversations}
          scans={trashedScans}
          onBack={back}
          onRestoreScan={uuids => {
            const restoredAt = new Date().toISOString();
            db.transaction(() => {
              uuids.forEach(uuid => {
                restoreScan(db, uuid, restoredAt, accountScope);
              });
            });
            bumpData();
          }}
          onDeleteScanForever={async uuids => {
            for (const uuid of uuids) {
              const deleted = await deleteScanEverywhere(db, uuid, { scope: accountScope });
              if (!deleted) throw new Error('Permanent deletion unavailable');
              bumpData();
            }
          }}
          onRestore={uuids => {
            const restoredAt = new Date().toISOString();
            db.transaction(() => {
              uuids.forEach(uuid => {
                if (!restoreConversation(db, uuid, restoredAt, accountScope)) {
                  throw new Error('Restore unavailable');
                }
              });
            });
            bumpData();
          }}
          onDeleteForever={async uuids => {
            // The same permanent deletion the retention sweep performs, so
            // the remote row goes too: deleting only locally means the
            // conversation returns on the next sign-in restore.
            //
            // Awaited before the bump because the local rows now go after the
            // remote one: refreshing first would re-read a Trash that has not
            // been emptied yet. A conversation whose remote delete failed
            // stays in the list, which is what actually happened to it.
            for (const uuid of uuids) {
              const deleted = await deleteConversationEverywhere(db, uuid, undefined, accountScope);
              if (!deleted) throw new Error('Permanent deletion unavailable');
              bumpData();
            }
          }}
        />
      );
  }
}
