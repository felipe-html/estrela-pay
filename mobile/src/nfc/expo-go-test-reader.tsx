/**
 * Leitor de teste, exclusivo do Expo Go em desenvolvimento (especificação, seção 7).
 * O Expo Go não lê NFC; aqui, botões entregam o UID dos cartões cadastrados e, no cadastro, de um novo.
 *
 * Para removê-lo, apague este arquivo: o app continua compilando e o Expo Go fica sem leitor.
 * Nos testes, apague o deste arquivo e a linha `kind: 'test'` de `create-reader.test.ts`.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { normalizeUid } from '@/domain';
import { colors, fontSize, radius, spacing } from '@/theme';

import type { CardReader, ReaderHandlers, SimulatedCard } from './types';

/** UID de 4 bytes. Começa por A3, nunca por 08, que o cadastro recusa. */
function randomUid(): string {
  const bytes = Array.from({ length: 3 }, () => Math.floor(Math.random() * 256));
  return normalizeUid(`A3${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`);
}

export function createTestReader(): CardReader {
  let current: ReaderHandlers | null = null;
  const present = (uid: string) => current?.onUid(uid);

  function TestControls({ cards, allowNew }: { cards: readonly SimulatedCard[]; allowNew: boolean }) {
    return (
      <View style={styles.box}>
        <Text style={styles.title}>Leitor de teste (Expo Go)</Text>
        <View style={styles.buttons}>
          {cards.map((card) => (
            <TestButton key={card.uid} label={card.label} onPress={() => present(card.uid)} />
          ))}
          {allowNew && <TestButton label="Cartão novo" onPress={() => present(randomUid())} />}
        </View>
      </View>
    );
  }

  return {
    open(handlers) {
      current = handlers;
      handlers.onStatus('ready');
      return {
        close: () => {
          if (current === handlers) current = null;
        },
      };
    },
    watchAvailability(listener) {
      listener('available');
      return () => {};
    },
    openSettings: async () => {},
    TestControls,
  };
}

function TestButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    borderColor: colors.line,
    borderRadius: radius.md,
    borderStyle: 'dashed',
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  title: { color: colors.muted, fontSize: fontSize.xs, textAlign: 'center' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  button: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.lg,
  },
  buttonText: { color: colors.text, fontSize: fontSize.sm, fontWeight: '600' },
});
