import { StyleSheet, View } from 'react-native';

import { CardSwatch } from '@/components/bank-card';
import { Button, IconButton } from '@/components/button';
import { Screen } from '@/components/screen';
import { AppText } from '@/components/text';
import { canAddCard, findPlayer, MAX_CARDS, messages } from '@/domain';
import { useFlow } from '@/flows';
import { useAppState } from '@/state';
import { colors, mixColors, radius, spacing } from '@/theme';

export default function CardsScreen() {
  const { open } = useFlow();
  const state = useAppState((s) => s);
  const canAdd = canAddCard(state);
  return (
    <Screen>
      <View style={styles.head}>
        <AppText variant="title">Cartões</AppText>
        <AppText style={styles.counter}>
          {state.cards.length} de {MAX_CARDS}
        </AppText>
      </View>
      <AppText variant="muted" style={styles.intro}>
        Cada cartão tem uma cor de etiqueta única. O nome dos jogadores é definido a cada partida.
      </AppText>

      <View style={styles.list}>
        {state.cards.map((card) => {
          const player = findPlayer(state, card.uid);
          return (
            <View key={card.uid} style={styles.row}>
              <CardSwatch color={card.color} />
              <View accessible style={styles.main}>
                <View style={styles.titleRow}>
                  <AppText style={styles.label}>{card.label}</AppText>
                  {player && (
                    <View style={styles.badge}>
                      <AppText style={styles.badgeText}>{player.name}</AppText>
                    </View>
                  )}
                </View>
                <AppText style={styles.uid}>{card.uid}</AppText>
              </View>
              <View style={styles.buttons}>
                <IconButton icon="pencil" label={`Editar ${card.label}`} onPress={() => open({ name: 'editCard', uid: card.uid })} />
                <IconButton icon="trash" label={`Excluir ${card.label}`} onPress={() => open({ name: 'deleteCard', uid: card.uid })} />
              </View>
            </View>
          );
        })}
        {state.cards.length === 0 && (
          <View style={styles.empty}>
            <AppText style={styles.emptyText}>Nenhum cartão cadastrado</AppText>
          </View>
        )}
      </View>

      <Button disabled={!canAdd} icon="nfc" label="Cadastrar cartão" onPress={() => open({ name: 'addCard' })} />
      {!canAdd && (
        <AppText variant="muted" style={styles.full}>
          {messages.noFreeColor}
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'baseline', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: spacing.sm },
  counter: { color: colors.muted, fontWeight: '600' },
  intro: { marginBottom: spacing.lg, marginTop: spacing.sm },
  list: { gap: 10, marginBottom: 18 },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    flexDirection: 'row',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  main: { flex: 1, gap: 3 },
  titleRow: { alignItems: 'center', columnGap: spacing.sm, flexDirection: 'row', flexWrap: 'wrap', rowGap: 2 },
  label: { flexShrink: 1, fontWeight: '600' },
  badge: {
    backgroundColor: mixColors(colors.surface, colors.credit, 0.22),
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  badgeText: { color: colors.credit, fontSize: 11, fontWeight: '700' },
  uid: { color: colors.muted, fontFamily: 'monospace', fontSize: 13 },
  buttons: { flexDirection: 'row', gap: 10 },
  empty: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18 },
  emptyText: { color: colors.muted, fontSize: 15, textAlign: 'center' },
  full: { marginTop: spacing.md, textAlign: 'center' },
});
