import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import logo from '@/assets/images/logo.png';
import { BankCard } from '@/components/bank-card';
import { Button, LinkButton } from '@/components/button';
import { formatDate, formatTime } from '@/components/format-date';
import { Icon, type IconName } from '@/components/icon';
import { RankingList } from '@/components/ranking-list';
import { Screen } from '@/components/screen';
import { Statement } from '@/components/statement';
import { AppText } from '@/components/text';
import { type Game, formatBalance, formatMoney, totalInGame } from '@/domain';
import { type GameFlow, useFlow } from '@/flows';
import { useAppState } from '@/state';
import { colors, fontSize, MAX_CONTENT_WIDTH, radius, spacing } from '@/theme';

export default function HomeScreen() {
  const game = useAppState((s) => s.game);
  return <Screen>{game ? <InGame game={game} /> : <NoGame />}</Screen>;
}

function NoGame() {
  const { open } = useFlow();
  const cardCount = useAppState((s) => s.cards.length);
  const initialBalance = useAppState((s) => s.settings.initialBalance);
  const lastRanking = useAppState((s) => s.lastRanking);
  return (
    <>
      <View style={styles.empty}>
        <Image source={logo} style={styles.emptyLogo} resizeMode="contain" />
        <AppText variant="title">Nenhuma partida</AppText>
        <AppText variant="muted" style={styles.emptyText}>
          {cardCount} cartão(ões) cadastrado(s) · saldo inicial {formatMoney(initialBalance)}
        </AppText>
      </View>
      <Button icon="plus" label="Nova partida" onPress={() => open({ name: 'newGame' })} />
      {lastRanking && (
        <>
          <View style={styles.sectionHead}>
            <AppText variant="section">Última partida</AppText>
            <AppText variant="muted">{formatDate(lastRanking.endedAt)}</AppText>
          </View>
          <RankingList players={lastRanking.players} />
        </>
      )}
    </>
  );
}

type Operation = { flow: GameFlow['name'] | 'newGame'; icon: IconName; label: string; color?: string };

const OPERATIONS: Operation[][] = [
  [
    { flow: 'credit', icon: 'credit', label: 'Creditar', color: colors.credit },
    { flow: 'debit', icon: 'debit', label: 'Debitar', color: colors.debit },
    { flow: 'transfer', icon: 'transfer', label: 'Transferir', color: colors.transfer },
  ],
  [
    { flow: 'reset', icon: 'reset', label: 'Reiniciar' },
    { flow: 'finish', icon: 'flag', label: 'Encerrar' },
    { flow: 'newGame', icon: 'plus', label: 'Nova partida' },
  ],
];

const VISIBLE_LOG_ENTRIES = 30;
const CARD_GAP = 12;
/** Largura, descontada a ampliação da fonte, a partir da qual dois cartões cabem lado a lado. */
const TWO_COLUMNS_FROM = 300;

function InGame({ game }: { game: Game }) {
  const { open } = useFlow();
  const cards = useAppState((s) => s.cards);
  const { showBalances, shortcutAmount } = useAppState((s) => s.settings);
  const window = useWindowDimensions();
  const contentWidth = Math.min(window.width, MAX_CONTENT_WIDTH) - 2 * spacing.xl;
  const twoColumns = window.width / window.fontScale >= TWO_COLUMNS_FROM;
  const cardWidth = twoColumns ? Math.floor((contentWidth - CARD_GAP) / 2) : contentWidth;

  return (
    <>
      <View style={styles.heroHead}>
        <AppText style={styles.heroLabel}>Dinheiro em jogo</AppText>
        <LinkButton label="Ranking" onPress={() => open({ name: 'finish' })} />
      </View>
      <AppText adjustsFontSizeToFit numberOfLines={1} style={styles.total}>
        {formatBalance(totalInGame(game), showBalances)}
      </AppText>
      <AppText style={styles.heroSub}>
        {game.players.length} jogadores · desde {formatTime(game.startedAt)}
      </AppText>

      <View style={styles.operations}>
        {OPERATIONS.map((row, i) => (
          <View key={i} style={styles.operationRow}>
            {row.map(({ flow, icon, label, color }) => (
              <Pressable
                key={flow}
                accessibilityLabel={label}
                accessibilityRole="button"
                onPress={() => open({ name: flow })}
                style={styles.operation}
              >
                {({ pressed }) => (
                  <>
                    <View style={[styles.tile, pressed && styles.tilePressed]}>
                      <Icon name={icon} size={30} color={color} />
                    </View>
                    <AppText adjustsFontSizeToFit numberOfLines={1} style={styles.operationLabel}>
                      {label}
                    </AppText>
                  </>
                )}
              </Pressable>
            ))}
          </View>
        ))}
      </View>

      <Pressable
        accessibilityLabel={`Atalho: creditar ${formatMoney(shortcutAmount)}`}
        accessibilityRole="button"
        onPress={() => open({ name: 'shortcut' })}
        style={({ pressed }) => [styles.shortcut, pressed && styles.shortcutPressed]}
      >
        <Icon name="bolt" size={28} color={colors.onHighlight} />
        <View style={styles.shortcutText}>
          <AppText style={styles.shortcutTitle}>Creditar {formatMoney(shortcutAmount)}</AppText>
          <AppText style={styles.shortcutSub}>Atalho</AppText>
        </View>
      </Pressable>

      <View style={[styles.sectionHead, styles.linkHead]}>
        <AppText variant="section">Cartões na partida</AppText>
        <LinkButton label="Editar" onPress={() => open({ name: 'players' })} />
      </View>
      <View style={styles.cards}>
        {game.players.map((player) => {
          const card = cards.find((item) => item.uid === player.uid);
          return (
            <View key={player.uid} style={{ width: cardWidth }}>
              <BankCard
                color={card?.color ?? null}
                label={card?.label ?? '?'}
                player={{ name: player.name, balance: formatBalance(player.balance, showBalances) }}
                uid={player.uid}
              />
            </View>
          );
        })}
      </View>

      <View style={styles.sectionHead}>
        <AppText variant="section">Extrato</AppText>
      </View>
      <Statement entries={game.log.slice(0, VISIBLE_LOG_ENTRIES)} />
    </>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingTop: spacing.xxl },
  emptyLogo: { height: 112, marginBottom: 18, width: 112 },
  emptyText: { marginBottom: spacing.xl + 4, marginTop: spacing.sm, textAlign: 'center' },
  sectionHead: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 14,
    marginTop: spacing.xxl,
  },
  // O link tem altura de toque: as margens descontam a sobra em volta do texto.
  linkHead: { marginBottom: 3, marginTop: 19 },
  heroHead: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  heroLabel: { fontSize: fontSize.lg },
  total: { fontSize: fontSize.hero, fontVariant: ['tabular-nums'], fontWeight: '700', letterSpacing: -0.8, marginBottom: 2, marginTop: -6 },
  heroSub: { color: colors.muted, fontSize: fontSize.sm },
  operations: { gap: spacing.lg, marginBottom: 18, marginTop: 28 },
  operationRow: { flexDirection: 'row', gap: CARD_GAP },
  operation: { alignItems: 'center', flex: 1, gap: spacing.sm, paddingHorizontal: 6 },
  tile: {
    alignItems: 'center',
    aspectRatio: 1.25,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    justifyContent: 'center',
    maxWidth: 104,
    width: '100%',
  },
  tilePressed: { backgroundColor: colors.surfaceRaised, transform: [{ scale: 0.96 }] },
  operationLabel: { fontSize: fontSize.sm, fontWeight: '600', textAlign: 'center' },
  shortcut: {
    alignItems: 'center',
    backgroundColor: colors.highlight,
    borderRadius: radius.lg,
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  shortcutPressed: { transform: [{ scale: 0.98 }] },
  shortcutText: { flex: 1 },
  shortcutTitle: { color: colors.onHighlight, fontSize: fontSize.lg, fontWeight: '700' },
  shortcutSub: { color: colors.onHighlight, fontSize: 13, opacity: 0.75 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP },
});
