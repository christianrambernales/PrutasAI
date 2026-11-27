import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useT } from '../i18n/LanguageContext';
import { COLORS, FONTS, RADIUS, SPACING } from '../tokens';
import { Icon } from './Icon';
import { AppText, Col, Row } from './primitives';

export interface FormFieldProps
  extends Omit<TextInputProps, 'style' | 'value' | 'onChangeText'> {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string | null;
  helperText?: string;
  required?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  testID?: string;
}

/**
 * Controlled accessible form input with visible label, 16dp text, >=48dp touch
 * height, inline error messaging tied via accessibilityHint, and optional
 * password visibility toggle that preserves input state.
 */
export function FormField({
  label,
  value,
  onChangeText,
  error,
  helperText,
  required,
  secureTextEntry,
  accessibilityLabel,
  accessibilityHint,
  containerStyle,
  inputStyle,
  editable = true,
  testID,
  ...rest
}: FormFieldProps) {
  const t = useT();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const hasError = Boolean(error && error.trim().length > 0);
  const isPassword = Boolean(secureTextEntry);
  const hintParts = [hasError ? error : null, helperText ?? null, accessibilityHint ?? null].filter(Boolean);
  const resolvedHint = hintParts.length > 0 ? hintParts.join('. ') : undefined;

  return (
    <Col gap={SPACING.xs} style={containerStyle}>
      <Row gap={SPACING.xs}>
        <AppText variant="secondarySemi" color={COLORS.text}>
          {label}
        </AppText>
        {required ? (
          <AppText variant="secondarySemi" color={COLORS.error} accessibilityElementsHidden>
            *
          </AppText>
        ) : null}
      </Row>
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputWrapFocused,
          hasError && styles.inputWrapError,
          !editable && styles.inputWrapDisabled,
        ]}
      >
        <TextInput
          {...rest}
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          editable={editable}
          secureTextEntry={isPassword ? !revealed : false}
          allowFontScaling
          placeholderTextColor={COLORS.textLight}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={resolvedHint}
          onFocus={e => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, inputStyle]}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? t.a11yHidePassword : t.a11yShowPassword}
            accessibilityState={{ expanded: revealed }}
            onPress={() => setRevealed(prev => !prev)}
            style={({ pressed }) => [
              styles.toggleBtn,
              pressed && { backgroundColor: COLORS.primarySurface },
            ]}
          >
            <Icon
              name={revealed ? 'eyeOff' : 'eye'}
              size={20}
              color={COLORS.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>
      {hasError ? (
        <Row gap={SPACING.xs} accessibilityLiveRegion="polite">
          <Icon name="warning" size={14} color={COLORS.error} />
          <AppText variant="secondary" color={COLORS.error} style={{ flexShrink: 1 }}>
            {error}
          </AppText>
        </Row>
      ) : helperText ? (
        <AppText variant="secondary" color={COLORS.textSecondary}>
          {helperText}
        </AppText>
      ) : null}
    </Col>
  );
}

export interface ErrorSummaryItem {
  field?: string;
  message: string;
}

export interface ErrorSummaryProps {
  errors: Array<string | ErrorSummaryItem>;
  title?: string;
  onPressError?: (field: string) => void;
  focusNonce?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Focusable alert banner summarizing validation failures on submit.
 */
export function ErrorSummary({
  errors,
  title,
  onPressError,
  focusNonce,
  style,
  testID,
}: ErrorSummaryProps) {
  const t = useT();
  const containerRef = useRef<View & { focus?: () => void }>(null);
  const hasErrors = errors.length > 0;
  const errorSignature = errors
    .map(item => (typeof item === 'string' ? item : `${item.field ?? ''}:${item.message}`))
    .join('|');

  useEffect(() => {
    if (hasErrors && typeof containerRef.current?.focus === 'function') {
      containerRef.current.focus();
    }
  }, [hasErrors, errorSignature, focusNonce]);

  if (!hasErrors) return null;

  const normalized = errors.map(item =>
    typeof item === 'string' ? { message: item } : item,
  );

  return (
    <View
      ref={containerRef}
      testID={testID ?? 'error-summary'}
      accessible
      focusable
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={[styles.summaryBox, style]}
    >
      <Col gap={SPACING.sm}>
        <Row gap={SPACING.sm}>
          <Icon name="warning" size={18} color={COLORS.error} />
          <AppText variant="bodySemi" color={COLORS.error} style={{ flexShrink: 1 }}>
            {title ?? t.a11yErrorSummaryTitle}
          </AppText>
        </Row>
        <Col gap={SPACING.sm}>
          {normalized.map((item, idx) => {
            if (item.field && onPressError) {
              return (
                <Pressable
                  key={`${item.field}-${idx}`}
                  accessibilityRole="button"
                  accessibilityLabel={item.message}
                  onPress={() => onPressError(item.field!)}
                  style={({ pressed }) => [
                    styles.summaryLink,
                    pressed && { backgroundColor: '#FECACA' },
                  ]}
                >
                  <AppText variant="secondarySemi" color={COLORS.error}>
                    • {item.message}
                  </AppText>
                </Pressable>
              );
            }
            return (
              <AppText key={idx} variant="secondary" color={COLORS.error}>
                • {item.message}
              </AppText>
            );
          })}
        </Col>
      </Col>
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.md,
    paddingLeft: SPACING.md,
    paddingRight: SPACING.xs,
  },
  inputWrapFocused: {
    borderColor: COLORS.focus,
    borderWidth: 2,
  },
  inputWrapError: {
    borderColor: COLORS.error,
    borderWidth: 2,
  },
  inputWrapDisabled: {
    backgroundColor: COLORS.fieldParchment,
    opacity: 0.7,
  },
  input: {
    flex: 1,
    minHeight: 48,
    fontSize: FONTS.sizes.body,
    color: COLORS.text,
    paddingVertical: SPACING.sm,
    paddingRight: SPACING.sm,
  },
  toggleBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
  },
  summaryBox: {
    backgroundColor: COLORS.errorSurface,
    borderWidth: 1.5,
    borderColor: COLORS.error,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  summaryLink: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.sm,
  },
});
