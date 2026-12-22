import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icon';
import { Sheet } from '@/components/sheet';
import { AppText } from '@/components/text';
import { colors, fontSize, radius, spacing, type Tone, tones, withAlpha } from '@/theme';

type ResultStepProps = {
  tone: Tone;
  icon: IconName;
  title: string;
  subtitle: string;
  rows: { label: string; value: string }[];
  onClose: () => void;
};

/** Operação concluída, com os novos saldos. */
export function ResultStep({ tone, icon, title, subtitle, rows, onClose }: ResultStepProps) {
  const color = tones[tone];
  return (
    <Sheet onCancel={onClose} footer={<Button label="OK" onPress={onClose} />}>
      <View accessibilityLiveRegion="polite" style={styles.result}>
        <View style={[styles.icon, { backgroundColor: withAlpha(color, 0.18) }]}>
          <Icon name={icon} size={36} color={color} />
        </View>
        <AppText adjustsFontSizeToFit numberOfLines={1} style={[styles.title, { color }]}>
          {title}
        </AppText>
        <AppText style={styles.subtitle}>{subtitle}</AppText>
        <View style={styles.rows}>
          {rows.map((row) => (
            <View key={row.label} accessible style={styles.row}>
              <AppText style={styles.label}>{row.label}</AppText>
              <AppText style={styles.value}>{row.value}</AppText>
            </View>
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  result: { paddingVertical: 6 },
  icon: {
    alignItems: 'center',
    alignSelf: 'center',
    borderRadius: radius.pill,
    height: 72,
    justifyContent: 'center',
    marginBottom: spacing.md,
    width: 72,
  },
  title: { fontSize: fontSize.result, fontWeight: '700', letterSpacing: -0.6, textAlign: 'center' },
  subtitle: { color: colors.muted, marginBottom: spacing.lg, marginTop: 2, textAlign: 'center' },
  rows: { gap: spacing.sm },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
    columnGap: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
  },
  label: { flexShrink: 1 },
  value: { fontSize: 18.5, fontVariant: ['tabular-nums'], fontWeight: '700', marginLeft: 'auto' },
});
