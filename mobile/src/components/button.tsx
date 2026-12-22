import { Pressable, StyleSheet, View } from 'react-native';

import { colors, MIN_TOUCH, radius, spacing } from '@/theme';

import { Icon, type IconName } from './icon';
import { AppText } from './text';

const VARIANTS = {
  primary: { background: colors.primary, text: colors.onPrimary },
  danger: { background: colors.danger, text: colors.onPrimary },
  ghost: { background: 'transparent', text: colors.muted },
  ghostDanger: { background: 'transparent', text: colors.danger },
} as const;

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  icon?: IconName;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', icon, disabled = false }: ButtonProps) {
  const { background, text } = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        icon && styles.big,
        { backgroundColor: background },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon && <Icon name={icon} color={text} />}
      <AppText style={[styles.buttonText, { color: text }]}>{label}</AppText>
    </Pressable>
  );
}

/** Botões lado a lado; quando não cabem, um embaixo do outro. */
export function ButtonRow({ children }: { children: React.ReactNode[] }) {
  return (
    <View style={styles.row}>
      {children.filter(Boolean).map((child, i) => (
        <View key={i} style={styles.rowItem}>
          {child}
        </View>
      ))}
    </View>
  );
}

/** Texto com seta, ao lado de títulos. */
export function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
    >
      <AppText style={styles.linkText}>{label}</AppText>
      <Icon name="chevron" size={20} color={colors.highlight} />
    </Pressable>
  );
}

/** Botão redondo só com ícone: `label` é lido pelo leitor de tela. */
export function IconButton({
  icon,
  label,
  onPress,
  large = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  large?: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.icon, large && styles.iconLarge, pressed && styles.pressed]}
    >
      <Icon name={icon} size={large ? 24 : 19} color={large ? colors.text : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: radius.md,
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  /** Ação principal da tela: as que têm ícone. */
  big: { paddingVertical: 16 },
  buttonText: { flexShrink: 1, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.35 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  rowItem: { flexBasis: 0, flexGrow: 1, minWidth: 120 },
  link: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs, minHeight: MIN_TOUCH, paddingHorizontal: 6 },
  linkText: { fontSize: 15, fontWeight: '600' },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    height: MIN_TOUCH,
    justifyContent: 'center',
    width: MIN_TOUCH,
  },
  iconLarge: { backgroundColor: colors.surface, height: 48, width: 48 },
});
