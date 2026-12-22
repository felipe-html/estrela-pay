import { useFocusEffect } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { AppText } from '@/components/text';
import { showToast } from '@/components/toast';
import { type AmountSetting, formatDecimal, parseSettingInput } from '@/domain';
import { useFlow } from '@/flows';
import { type ReaderAvailability, useReaderAvailability } from '@/nfc';
import { actions, useAppState } from '@/state';
import { colors, fontSize, radius, spacing } from '@/theme';

const SAVED = 'Ajuste salvo';

const READER: Record<ReaderAvailability, { label: string; color: string }> = {
  available: { label: 'Disponível', color: colors.credit },
  disabled: { label: 'Desligado', color: colors.danger },
  unavailable: { label: 'Indisponível', color: colors.danger },
};

export default function SettingsScreen() {
  const { open } = useFlow();
  const availability = useReaderAvailability();
  const reader = availability && READER[availability];
  return (
    <Screen>
      <AppText variant="title" style={styles.title}>
        Ajustes
      </AppText>
      <AmountField
        hint="Valor de cada jogador ao começar uma partida e sugestão ao reiniciar."
        label="Saldo inicial"
        setting="initialBalance"
      />
      <AmountField hint="Crédito rápido (ex.: passar pelo ponto de partida)." label="Valor do atalho" setting="shortcutAmount" />
      <View accessible style={[styles.field, styles.row]}>
        <View style={styles.rowText}>
          <AppText style={styles.label}>Leitor NFC</AppText>
          <AppText style={styles.hint}>Usado para identificar os cartões.</AppText>
        </View>
        {reader && <AppText style={{ color: reader.color }}>{reader.label}</AppText>}
      </View>
      <Button icon="trash" label="Apagar todos os dados" onPress={() => open({ name: 'wipe' })} variant="ghostDanger" />
    </Screen>
  );
}

/** Valor com máscara: os dígitos entram pelos centavos. Salva ao sair do campo. */
function AmountField({ setting, label, hint }: { setting: AmountSetting; label: string; hint: string }) {
  const saved = useAppState((s) => s.settings[setting]);
  // null enquanto não há edição: mostra o valor salvo.
  const [draft, setDraft] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  function commit() {
    setDraft(null);
    if (draft === null || draft === saved) return;
    const result = actions.setAmountSetting(setting, draft);
    showToast(result.ok ? SAVED : result.error);
  }

  // No Android, fechar o teclado pelo botão voltar mantém o foco no campo.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => input.current?.blur());
    return () => subscription.remove();
  }, []);

  // Trocar de aba não tira o foco do campo.
  useFocusEffect(useCallback(() => () => input.current?.blur(), []));

  return (
    <View style={styles.field}>
      <AppText style={styles.label}>{label}</AppText>
      <AppText style={styles.hint}>{hint}</AppText>
      <Pressable accessible={false} onPress={() => input.current?.focus()} style={[styles.money, focused && styles.moneyFocused]}>
        <AppText style={styles.currency}>R$</AppText>
        <TextInput
          ref={input}
          accessibilityLabel={`${label}, em reais`}
          cursorColor={colors.highlight}
          keyboardType="number-pad"
          onBlur={() => {
            setFocused(false);
            commit();
          }}
          onChangeText={(text) => setDraft(parseSettingInput(text))}
          onFocus={() => setFocused(true)}
          returnKeyType="done"
          selectionColor={colors.primary}
          style={styles.moneyInput}
          value={formatDecimal(draft ?? saved)}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: spacing.sm, marginTop: spacing.sm },
  field: { backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: spacing.md, padding: spacing.lg },
  label: { fontWeight: '600', marginBottom: spacing.xs },
  hint: { color: colors.muted, fontSize: 13 },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.md },
  rowText: { flex: 1 },
  money: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingHorizontal: 14,
  },
  moneyFocused: { borderColor: colors.primary },
  currency: { color: colors.muted, fontWeight: '600' },
  moneyInput: {
    color: colors.text,
    flex: 1,
    fontSize: fontSize.xl,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    minHeight: 48,
    minWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 10,
    textAlign: 'right',
  },
});
