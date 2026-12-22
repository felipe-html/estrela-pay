import { StyleSheet, Text, type TextProps } from 'react-native';

import { colors, fontSize } from '@/theme';

/** Texto do app: todo `Text` começa claro sobre o fundo escuro. */
export function AppText({ variant = 'body', style, ...props }: TextProps & { variant?: keyof typeof variants }) {
  const isHeader = variant === 'title' || variant === 'heading' || variant === 'section';
  return <Text accessibilityRole={isHeader ? 'header' : undefined} {...props} style={[variants[variant], style]} />;
}

/** Trecho em negrito dentro de outro texto, do qual herda cor e tamanho. */
export function Bold({ children }: { children: string }) {
  return <Text style={styles.bold}>{children}</Text>;
}

const styles = StyleSheet.create({ bold: { fontWeight: '700' } });

const variants = StyleSheet.create({
  title: { color: colors.text, fontSize: fontSize.title, fontWeight: '700' },
  heading: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  section: { color: colors.text, fontSize: fontSize.lg, fontWeight: '600' },
  body: { color: colors.text, fontSize: fontSize.md },
  muted: { color: colors.muted, fontSize: fontSize.md, lineHeight: 22 },
  small: { color: colors.muted, fontSize: fontSize.xs },
});
