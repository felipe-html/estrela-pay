import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { MAX_CONTENT_WIDTH, spacing } from '@/theme';

/** Conteúdo rolável de uma aba. Cabeçalho e navegação ficam no layout das abas. */
export function Screen({ children }: { children: ReactNode }) {
  return <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>;
}

const styles = StyleSheet.create({
  content: {
    alignSelf: 'center',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    width: '100%',
  },
});
