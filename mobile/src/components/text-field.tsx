import { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { colors, fontSize, radius } from '@/theme';

import { AppText } from './text';

type TextFieldProps = Omit<TextInputProps, 'style'> & { accessibilityLabel: string; error: string | null };

/** Campo de texto com a linha de erro embaixo, que já ocupa seu espaço vazia. */
export function TextField({ error, ...props }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <>
      <TextInput
        autoCorrect={false}
        cursorColor={colors.highlight}
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        selectionColor={colors.primary}
        submitBehavior="submit"
        {...props}
        onBlur={() => setFocused(false)}
        onFocus={() => setFocused(true)}
        style={[styles.input, focused && styles.focused]}
      />
      <AppText accessibilityLiveRegion="assertive" style={styles.error}>
        {error ?? ' '}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderRadius: radius.sm,
    borderWidth: 1,
    color: colors.text,
    fontSize: fontSize.lg,
    minHeight: 51,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  focused: { borderColor: colors.primary },
  error: { color: colors.danger, fontSize: 13.5, marginTop: 6 },
});
