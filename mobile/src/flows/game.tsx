import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, ButtonRow } from '@/components/button';
import { RankingList } from '@/components/ranking-list';
import { Sheet } from '@/components/sheet';
import { AppText, Bold } from '@/components/text';
import { showToast } from '@/components/toast';
import {
  addToLineup,
  canPrepareGame,
  canStartGame,
  colorById,
  currentRanking,
  findCard,
  formatMoney,
  isLineupComplete,
  type Lineup,
  messages,
  validateLineupCard,
} from '@/domain';
import { actions, store, useAppState } from '@/state';
import { colors, radius } from '@/theme';

import { ConfirmStep } from './steps/confirm-step';
import { NameStep } from './steps/name-step';
import { ScanStep } from './steps/scan-step';

type FlowProps = { onClose: () => void };
type NewGameStep = { name: 'discard' | 'scan' | 'quit' } | { name: 'player'; uid: string };

/** Avisa e leva à aba Cartões quando ainda não dá para montar uma partida. */
export function sendToCardsIfTooFew(): boolean {
  if (canPrepareGame(store.getState())) return false;
  showToast(messages.needTwoCards);
  router.navigate('/cartoes');
  return true;
}

/** A partida atual só é trocada quando a nova começa: cancelar em qualquer etapa a preserva. */
export function NewGameFlow({ onClose }: FlowProps) {
  const state = useAppState((s) => s);
  const [lineup, setLineup] = useState<Lineup>([]);
  const [step, setStep] = useState<NewGameStep>({ name: state.game ? 'discard' : 'scan' });

  function start(players: Lineup) {
    const result = actions.startGame(players);
    showToast(result.ok ? `Partida iniciada com ${players.length} jogadores` : result.error);
    onClose();
  }

  switch (step.name) {
    case 'discard':
      return (
        <ConfirmStep
          title="Começar nova partida?"
          message="A partida atual será descartada sem mostrar o ranking."
          confirmLabel="Descartar e começar"
          onConfirm={() => (sendToCardsIfTooFew() ? onClose() : setStep({ name: 'scan' }))}
          onCancel={onClose}
        />
      );

    case 'scan':
      return (
        <ScanStep
          kicker="Nova partida"
          title={`Cartão do jogador ${lineup.length + 1}`}
          hint={
            lineup.length > 0 ? (
              'Aproxime o próximo cartão, ou comece a partida.'
            ) : (
              <>
                Aproxime cada cartão que vai jogar. Saldo inicial: <Bold>{formatMoney(state.settings.initialBalance)}</Bold>.
              </>
            )
          }
          action={canStartGame(lineup) ? { label: `Começar com ${lineup.length}`, onPress: () => start(lineup) } : undefined}
          validate={(uid) => validateLineupCard(store.getState(), lineup, uid)}
          onAccept={(uid) => setStep({ name: 'player', uid })}
          onCancel={() => (lineup.length > 0 ? setStep({ name: 'quit' }) : onClose())}
        >
          {lineup.length > 0 && (
            <View style={styles.pills}>
              {lineup.map((player) => (
                <View key={player.uid} style={styles.pill}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: colorById(findCard(state, player.uid)?.color ?? null)?.hex ?? colors.noCardColor },
                    ]}
                  />
                  <AppText style={styles.pillText}>{player.name}</AppText>
                </View>
              ))}
            </View>
          )}
        </ScanStep>
      );

    case 'player':
      return (
        <NameStep
          title={`Nome do jogador ${lineup.length + 1}`}
          submitLabel="Adicionar"
          cardLabel={findCard(state, step.uid)?.label ?? '?'}
          onSubmit={(name) => {
            const result = addToLineup(store.getState(), lineup, step.uid, name);
            if (!result.ok) return result.error;
            if (isLineupComplete(store.getState(), result.value)) {
              start(result.value);
            } else {
              setLineup(result.value);
              setStep({ name: 'scan' });
            }
            return null;
          }}
          onCancel={() => setStep({ name: 'scan' })}
        />
      );

    case 'quit':
      return (
        <ConfirmStep
          title="Cancelar a nova partida?"
          message={`${lineup.length} jogador(es) já adicionados serão descartados.`}
          confirmLabel="Sim, cancelar"
          onConfirm={onClose}
          onCancel={() => setStep({ name: 'scan' })}
        />
      );
  }
}

export function FinishFlow({ onClose }: FlowProps) {
  const state = useAppState((s) => s);
  const players = currentRanking(state);
  return (
    <Sheet
      kicker="Encerrar"
      title="Ranking da partida"
      hint={`Somente os ${players.length} cartões desta partida.`}
      tone="accent"
      onCancel={onClose}
      footer={
        <ButtonRow>
          <Button label="Voltar ao jogo" onPress={onClose} variant="ghost" />
          <Button
            label="Encerrar partida"
            onPress={() => {
              const result = actions.finishGame();
              showToast(result.ok ? 'Partida encerrada' : result.error);
              onClose();
            }}
            variant="danger"
          />
        </ButtonRow>
      }
    >
      <RankingList players={players} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  pill: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    flexDirection: 'row',
    gap: 6,
    paddingLeft: 6,
    paddingRight: 10,
    paddingVertical: 4,
  },
  dot: { borderRadius: radius.pill, height: 12, width: 12 },
  pillText: { flexShrink: 1, fontSize: 13 },
});
