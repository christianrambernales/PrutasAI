import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import {
  normalizeCoarseLocation,
  type Place,
  searchPlaces,
} from '../../core/geo/geocoding';
import {
  AppText,
  BtnForestFull,
  BtnSubtle,
  Col,
  COLORS,
  FONTS,
  FormField,
  FrostedCard,
  GreenTopCell,
  Icon,
  Row,
  Screen,
  SPACING,
  StatusBadge,
  useT,
} from '../../ui';
import { useDeviceLocation } from './useDeviceLocation';

export interface LocationPreset {
  id: string;
  label: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  elevationM: number | null;
}

export const LOCATION_PRESETS: LocationPreset[] = [
  {
    id: 'indang-cavite',
    label: 'Indang, Cavite',
    region: 'Calabarzon',
    country: 'Philippines',
    latitude: 14.2,
    longitude: 120.88,
    elevationM: 310,
  },
  {
    id: 'silang-cavite',
    label: 'Silang, Cavite',
    region: 'Calabarzon',
    country: 'Philippines',
    latitude: 14.23,
    longitude: 120.97,
    elevationM: 300,
  },
  {
    id: 'tagaytay-cavite',
    label: 'Tagaytay, Cavite',
    region: 'Calabarzon',
    country: 'Philippines',
    latitude: 14.12,
    longitude: 120.96,
    elevationM: 640,
  },
  {
    id: 'dasmarinas-cavite',
    label: 'Dasmariñas, Cavite',
    region: 'Calabarzon',
    country: 'Philippines',
    latitude: 14.33,
    longitude: 120.94,
    elevationM: 75,
  },
  {
    id: 'trece-martires-cavite',
    label: 'Trece Martires, Cavite',
    region: 'Calabarzon',
    country: 'Philippines',
    latitude: 14.28,
    longitude: 120.87,
    elevationM: 85,
  },
  {
    id: 'alfonso-cavite',
    label: 'Alfonso, Cavite',
    region: 'Calabarzon',
    country: 'Philippines',
    latitude: 14.14,
    longitude: 120.85,
    elevationM: 430,
  },
  {
    id: 'los-banos-laguna',
    label: 'Los Baños, Laguna',
    region: 'Calabarzon',
    country: 'Philippines',
    latitude: 14.17,
    longitude: 121.24,
    elevationM: 32,
  },
  {
    id: 'davao',
    label: 'Davao City, Davao del Sur',
    region: 'Davao Region',
    country: 'Philippines',
    latitude: 7.07,
    longitude: 125.61,
    elevationM: 22,
  },
  {
    id: 'tagum',
    label: 'Tagum City, Davao del Norte',
    region: 'Davao Region',
    country: 'Philippines',
    latitude: 7.45,
    longitude: 125.81,
    elevationM: 18,
  },
  {
    id: 'cdo',
    label: 'Cagayan de Oro, Misamis Oriental',
    region: 'Northern Mindanao',
    country: 'Philippines',
    latitude: 8.48,
    longitude: 124.65,
    elevationM: 15,
  },
  {
    id: 'quezon-city',
    label: 'Quezon City, Metro Manila',
    region: 'NCR',
    country: 'Philippines',
    latitude: 14.68,
    longitude: 121.04,
    elevationM: 42,
  },
];

export interface LocationPickerScreenProps {
  current?: { label: string; latitude?: number; longitude?: number } | Place | null;
  currentLocation?: string | null;
  onChoose?: (place: Place) => void;
  onSelectLocation?: (label: string) => void;
  onUseDeviceGps?: () => void;
  onCancel?: () => void;
  onBack?: () => void;
  style?: StyleProp<ViewStyle>;
}

function presetToPlace(preset: LocationPreset): Place {
  return normalizeCoarseLocation({
    label: preset.label,
    region: preset.region,
    country: preset.country,
    latitude: preset.latitude,
    longitude: preset.longitude,
    elevationM: preset.elevationM,
  });
}

export function LocationPickerScreen({
  current,
  currentLocation,
  onChoose,
  onSelectLocation,
  onUseDeviceGps,
  onCancel,
  onBack,
  style,
}: LocationPickerScreenProps) {
  const t = useT();
  const device = useDeviceLocation();
  const [query, setQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<Place[]>([]);
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  const selectedLabel = current?.label ?? currentLocation ?? null;
  const cancelHandler = onCancel ?? onBack;
  const isLocating = device.status === 'locating';

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setRemoteResults([]);
      return;
    }

    let cancelled = false;
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : undefined;

    searchPlaces(trimmed, { signal: controller?.signal })
      .then(places => {
        if (!cancelled) {
          setRemoteResults(places);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteResults([]);
        }
      });

    return () => {
      cancelled = true;
      controller?.abort();
    };
  }, [query]);

  useEffect(() => {
    if (device.status === 'ready' && device.place) {
      const normalized = normalizeCoarseLocation(device.place);
      onSelectLocation?.(normalized.label);
      onChoose?.(normalized);
    }
  }, [device.status, device.place, onChoose, onSelectLocation]);

  const filteredPresets = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return LOCATION_PRESETS;
    return LOCATION_PRESETS.filter(
      preset =>
        preset.label.toLowerCase().includes(trimmed) ||
        preset.region.toLowerCase().includes(trimmed),
    );
  }, [query]);

  const combinedResults = useMemo<Place[]>(() => {
    const presetPlaces = filteredPresets.map(presetToPlace);
    if (!query.trim()) return presetPlaces;
    const seen = new Set(presetPlaces.map(p => p.label.toLowerCase()));
    const merged = [...presetPlaces];
    for (const item of remoteResults) {
      if (!seen.has(item.label.toLowerCase())) {
        seen.add(item.label.toLowerCase());
        merged.push(normalizeCoarseLocation(item));
      }
    }
    return merged;
  }, [filteredPresets, query, remoteResults]);

  const handleSelectPlace = (place: Place) => {
    const normalized = normalizeCoarseLocation(place);
    onSelectLocation?.(normalized.label);
    onChoose?.(normalized);
  };

  const handleUseGps = () => {
    onUseDeviceGps?.();
    void device.locate();
  };

  return (
    <Screen testID="location-picker-screen" style={style}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <GreenTopCell
          testID="location-picker-top-cell"
          title={t.selectLocation}
          subtitle={t.coarseLocationSubtitle}
          rightAction={
            cancelHandler ? (
              <BtnSubtle
                label={t.cancel}
                accessibilityLabel={t.goBack}
                textColor="#ffffff"
                onPress={cancelHandler}
                style={styles.cancelBtn}
              />
            ) : undefined
          }
        />

        <FrostedCard accentBorder="forest" style={styles.infoBanner}>
          <Row gap={SPACING.xs} align="center">
            <Icon name="pin" size={16} color="#154d2e" />
            <AppText variant="secondary" color={COLORS.text} style={[styles.flexText, styles.justified]}>
              {t.privacyLocationCoarseBody}
            </AppText>
          </Row>
        </FrostedCard>

        <BtnForestFull
          label={isLocating ? t.locating : t.useMyLocation2}
          icon={<Icon name="pin" size={18} color="#ffffff" />}
          disabled={isLocating}
          onPress={handleUseGps}
          testID="location-gps-button"
        />

        {device.status === 'denied' ||
        device.status === 'blocked' ||
        device.status === 'error' ? (
          <FrostedCard accentBorder="amber" style={styles.warningBanner}>
            <Row gap={SPACING.xs} align="center" accessibilityLiveRegion="polite">
              <Icon name="warning" size={16} color={COLORS.warningText} />
              <AppText
                variant="secondary"
                color={COLORS.warningText}
                style={[styles.flexText, styles.justified]}
              >
                {device.status === 'blocked'
                  ? t.locationBlocked
                  : device.status === 'denied'
                    ? t.locationDenied
                    : t.locationFailed}
              </AppText>
            </Row>
          </FrostedCard>
        ) : null}

        <FrostedCard style={styles.card}>
          <FormField
            label={t.cityOrMunicipality}
            value={query}
            onChangeText={setQuery}
            placeholder={t.searchAnyTown}
            accessibilityLabel={t.searchAnyTown}
            testID="location-search-input"
          />

          {combinedResults.length === 0 ? (
            <AppText variant="secondary" color={COLORS.textSecondary} style={styles.justified}>
              {t.locationNoMatches}
            </AppText>
          ) : (
            <View style={styles.presetList} accessibilityRole="list">
              {combinedResults.map(place => {
                const isSelected = selectedLabel === place.label;
                const focusId = `${place.label}-${place.latitude}`;
                return (
                  <Pressable
                    key={focusId}
                    accessibilityRole="button"
                    accessibilityLabel={place.label}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => handleSelectPlace(place)}
                    onFocus={() => setFocusedKey(focusId)}
                    onBlur={() => setFocusedKey(cur => (cur === focusId ? null : cur))}
                    style={({ pressed }) => [
                      styles.presetRow,
                      isSelected ? styles.presetRowActive : styles.presetRowInactive,
                      pressed && !isSelected && styles.presetRowPressed,
                      focusedKey === focusId && styles.focused,
                    ]}
                  >
                    <Row gap={SPACING.xs} align="center" style={styles.flexText}>
                      <Icon
                        name="pin"
                        size={18}
                        color={isSelected ? '#154d2e' : COLORS.textSecondary}
                      />
                      <Col style={styles.flexText} gap={2}>
                        <Text
                          style={[
                            styles.presetText,
                            isSelected ? styles.presetTextActive : styles.presetTextInactive,
                          ]}
                        >
                          {place.label}
                        </Text>
                        {place.region ? (
                          <AppText variant="secondary" color={COLORS.textLight}>
                            {place.region}
                          </AppText>
                        ) : null}
                      </Col>
                    </Row>
                    {isSelected ? (
                      <StatusBadge variant="healthy" label={t.currentLocationBadge} />
                    ) : (
                      <Icon name="chevronRight" size={18} color={COLORS.textSecondary} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </FrostedCard>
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
  cancelBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 10,
    minHeight: 48,
    justifyContent: 'center',
  },
  card: {
    gap: 10,
  },
  flexText: {
    flex: 1,
  },
  justified: {
    textAlign: 'justify',
  },
  presetList: {
    flexDirection: 'column',
    gap: 6,
    marginTop: 4,
  },
  presetRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  presetRowActive: {
    backgroundColor: '#eaf4ed',
    borderColor: '#154d2e',
  },
  presetRowInactive: {
    backgroundColor: '#f8faf9',
    borderColor: '#e2ece6',
  },
  presetRowPressed: {
    opacity: 0.85,
    backgroundColor: '#dcfce7',
  },
  presetText: {
    fontSize: 14,
    fontFamily: FONTS.semiBold,
  },
  presetTextActive: {
    color: '#154d2e',
    fontWeight: '800',
    fontFamily: FONTS.extraBold,
  },
  presetTextInactive: {
    color: '#1e293b',
    fontWeight: '600',
  },
  infoBanner: {
    backgroundColor: '#eaf4ed',
  },
  warningBanner: {
    backgroundColor: COLORS.warningSurface,
  },
  focused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
});
