import { StyleSheet, View } from 'react-native';

import { formatMoney, type RankingPlayer } from '@/domain';
import { colors, mixColors, radius, spacing, withAlpha } from '@/theme';

import { CardSwatch } from './bank-card';
import { AppText } from './text';

const MEDALS = ['🥇', '🥈', '🥉'];

/** Jogadores já ordenados pelo domínio. */
export function RankingList({ players }: { players: readonly RankingPlayer[] }) {
  return (
    <View style={styles.list}>
      {players.map((player, i) => (
        <View
          key={player.name}
          accessible
          accessibilityLabel={`${i + 1}º lugar: ${player.name}, ${formatMoney(player.balance)}`}
          style={[styles.row, i === 0 && styles.first]}
        >
          <AppText style={styles.position}>{MEDALS[i] ?? `${i + 1}º`}</AppText>
          <CardSwatch color={player.color} small />
          <AppText style={styles.name}>{player.name}</AppText>
          <AppText style={styles.balance}>{formatMoney(player.balance)}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: 'transparent',
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  first: {
    backgroundColor: mixColors(colors.surface, colors.highlight, 0.16),
    borderColor: withAlpha(colors.highlight, 0.6),
  },
  position: { color: colors.muted, fontSize: 19, fontWeight: '800', minWidth: 28, textAlign: 'center' },
  name: { flexBasis: 80, flexGrow: 1, flexShrink: 1, fontWeight: '600' },
  balance: { fontVariant: ['tabular-nums'], fontWeight: '700' },
});
