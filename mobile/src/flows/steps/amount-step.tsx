import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Button, ButtonRow } from '@/components/button';
import { Icon } from '@/components/icon';
import { Sheet } from '@/components/sheet';
import { AppText } from '@/components/text';
import { addChip, centsToDigits, digitsToCents, formatMoney, isPositiveAmount, KEYPAD_CHIPS, KEYPAD_KEYS, pressKey } from '@/domain';
import { colors, fontSize, MIN_TOUCH, radius, spacing, type Tone, tones } from '@/theme';

type AmountStepProps = {
  kicker: string;
  title: string;
  hint?: string;
  tone: Tone;
  /** Em centavos; o teclado descarta os centavos. */
  initial?: number;
  confirmLabel?: string;
  onConfirm: (amount: number) => void;
  onCancel: () => void;
};

const KEY_ROWS = [0, 3, 6, 9].map((start) => KEYPAD_KEYS.slice(start, start + 3));
const chipLabel = (value: number) => (value >= 1000 ? `+${value / 1000}k` : `+${value}`);

/** Abaixo desta altura de janela, teclas mais baixas mantêm o teclado inteiro à vista. */
const SHORT_WINDOW = 700;

/** Teclado de valores em reais inteiros. */
export function AmountStep({ kicker, title, hint, tone, initial = 0, confirmLabel = 'Continuar', onConfirm, onCancel }: AmountStepProps) {
  const [digits, setDigits] = useState(() => centsToDigits(initial));
  const short = useWindowDimensions().height < SHORT_WINDOW;
  const amount = digitsToCents(digits);
  const color = tones[tone];
  return (
    <Sheet
      kicker={kicker}
      title={title}
      hint={hint}
      tone={tone}
      onCancel={onCancel}
      footer={
        <ButtonRow>
          <Button label="Cancelar" onPress={onCancel} variant="ghost" />
          <Button disabled={!isPositiveAmount(amount)} label={confirmLabel} onPress={() => onConfirm(amount)} />
        </ButtonRow>
      }
    >
      <View style={[styles.display, { borderBottomColor: color }]}>
        <AppText
          accessibilityLabel={`Valor: ${formatMoney(amount)}`}
          accessibilityLiveRegion="polite"
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          style={[styles.amount, { color }]}
        >
          {formatMoney(amount)}
        </AppText>
      </View>
      <View style={styles.chips}>
        {KEYPAD_CHIPS.map((value) => (
          <Chip
            key={value}
            accessibilityLabel={`Somar ${formatMoney(digitsToCents(String(value)))}`}
            label={chipLabel(value)}
            onPress={() => setDigits((current) => addChip(current, value))}
          />
        ))}
        <Chip label="Limpar" onPress={() => setDigits('')} />
      </View>
      <View style={styles.keypad}>
        {KEY_ROWS.map((row) => (
          <View key={row.join()} style={styles.keyRow}>
            {row.map((key) => (
              <Pressable
                key={key}
                accessibilityLabel={key === 'backspace' ? 'Apagar' : key}
                accessibilityRole="button"
                onPress={() => setDigits((current) => pressKey(current, key))}
                style={({ pressed }) => [styles.key, short && styles.keyShort, pressed && styles.keyPressed]}
              >
                {key === 'backspace' ? (
                  <Icon name="backspace" size={26} />
                ) : (
                  <AppText maxFontSizeMultiplier={1.5} style={styles.keyText}>
                    {key}
                  </AppText>
                )}
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </Sheet>
  );
}

function Chip({ label, accessibilityLabel, onPress }: { label: string; accessibilityLabel?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={accessibilityLabel ?? label} accessibilityRole="button" onPress={onPress} style={styles.chipTouch}>
      {({ pressed }) => (
        <View style={[styles.chip, pressed && styles.keyPressed]}>
          <AppText style={styles.chipText}>{label}</AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  display: { borderBottomWidth: 2, marginBottom: 10, marginHorizontal: 24, marginTop: 6, paddingBottom: 4, paddingTop: 10 },
  amount: { fontSize: fontSize.hero, fontVariant: ['tabular-nums'], fontWeight: '700', letterSpacing: -0.8, textAlign: 'center' },
  // A área de toque é mais alta que a etiqueta desenhada.
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 8, rowGap: 0 },
  chipTouch: { justifyContent: 'center', minHeight: MIN_TOUCH, minWidth: MIN_TOUCH, paddingHorizontal: 3 },
  chip: { backgroundColor: colors.surfaceRaised, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { fontSize: 13.5, fontWeight: '600', textAlign: 'center' },
  keypad: { gap: spacing.sm },
  keyRow: { flexDirection: 'row', gap: spacing.sm },
  key: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    flex: 1,
    justifyContent: 'center',
    minHeight: 57,
  },
  keyShort: { minHeight: MIN_TOUCH },
  keyPressed: { backgroundColor: colors.line },
  keyText: { fontSize: 22, fontWeight: '600' },
});
