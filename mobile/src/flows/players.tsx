import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardSwatch } from '@/components/bank-card';
import { Button, ButtonRow, IconButton } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { AppText, Bold } from '@/components/text';
import {
  canRemovePlayer,
  findCard,
  findPlayer,
  formatBalance,
  formatMoney,
  hasIdleCard,
  messages,
  validateJoinCard,
} from '@/domain';
import { actions, store, useAppState } from '@/state';
import { colors, radius } from '@/theme';

import { ConfirmStep } from './steps/confirm-step';
import { NameStep } from './steps/name-step';
import { ScanStep } from './steps/scan-step';

type PlayersStep = { name: 'list' | 'scan' } | { name: 'join' | 'rename' | 'remove'; uid: string };

/** Muda quem joga com a partida em andamento. Cada mudança volta para a lista. */
export function PlayersFlow({ onClose }: { onClose: () => void }) {
  const state = useAppState((s) => s);
  const [step, setStep] = useState<PlayersStep>({ name: 'list' });
  const [error, setError] = useState<string | null>(null);
  const players = state.game?.players ?? [];

  function goTo(next: PlayersStep) {
    setError(null);
    setStep(next);
  }
  const toList = () => goTo({ name: 'list' });

  switch (step.name) {
    case 'list': {
      const canRemove = canRemovePlayer(state);
      const canJoin = hasIdleCard(state);
      return (
        <Sheet
          kicker="Partida"
          title="Editar jogadores"
          tone="accent"
          onCancel={onClose}
          footer={
            <ButtonRow>
              <Button label="Fechar" onPress={onClose} variant="ghost" />
              {canJoin && <Button label="Adicionar cartão" onPress={() => goTo({ name: 'scan' })} />}
            </ButtonRow>
          }
        >
          <View style={styles.list}>
            {players.map((player) => {
              const card = findCard(state, player.uid);
              return (
                <View key={player.uid} style={styles.row}>
                  <CardSwatch color={card?.color ?? null} />
                  <View accessible style={styles.main}>
                    <AppText style={styles.name}>{player.name}</AppText>
                    <AppText variant="small">{card?.label ?? '?'}</AppText>
                  </View>
                  <IconButton
                    icon="pencil"
                    label={`Mudar o nome de ${player.name}`}
                    onPress={() => goTo({ name: 'rename', uid: player.uid })}
                  />
                  {canRemove && (
                    <IconButton
                      icon="trash"
                      label={`Remover ${player.name} da partida`}
                      onPress={() => goTo({ name: 'remove', uid: player.uid })}
                    />
                  )}
                </View>
              );
            })}
          </View>
          {error && <AppText style={[styles.note, styles.error]}>{error}</AppText>}
          {!canRemove && (
            <AppText variant="muted" style={styles.note}>
              {messages.needTwoPlayers}.
            </AppText>
          )}
          {!canJoin && (
            <AppText variant="muted" style={styles.note}>
              Todos os cartões cadastrados já estão na partida.
            </AppText>
          )}
        </Sheet>
      );
    }

    case 'scan':
      return (
        <ScanStep
          kicker="Partida"
          title="Adicionar cartão"
          hint={
            <>
              Aproxime o cartão que vai entrar. Saldo inicial: <Bold>{formatMoney(state.settings.initialBalance)}</Bold>.
            </>
          }
          validate={(uid) => validateJoinCard(store.getState(), uid)}
          onAccept={(uid) => goTo({ name: 'join', uid })}
          onCancel={toList}
        />
      );

    case 'join':
      return (
        <NameStep
          title="Nome do novo jogador"
          cardLabel={findCard(state, step.uid)?.label ?? '?'}
          submitLabel="Adicionar"
          onSubmit={(name) => {
            const result = actions.addPlayer(step.uid, name);
            if (!result.ok) return result.error;
            toList();
            return null;
          }}
          onCancel={toList}
        />
      );

    case 'rename':
      return (
        <NameStep
          title="Nome do jogador"
          cardLabel={findCard(state, step.uid)?.label ?? '?'}
          initialName={findPlayer(state, step.uid)?.name}
          submitLabel="Salvar"
          onSubmit={(name) => {
            const result = actions.renamePlayer(step.uid, name);
            if (!result.ok) return result.error;
            toList();
            return null;
          }}
          onCancel={toList}
        />
      );

    case 'remove': {
      const player = findPlayer(state, step.uid);
      return (
        <ConfirmStep
          title={`Remover ${player?.name ?? '?'} da partida?`}
          message={
            <>
              O saldo de <Bold>{formatBalance(player?.balance ?? 0, state.settings.showBalances)}</Bold> sai do jogo. Se o cartão
              voltar, recomeça com o saldo inicial. O cartão continua cadastrado.
            </>
          }
          confirmLabel="Remover"
          onConfirm={() => {
            const result = actions.removePlayer(step.uid);
            toList();
            if (!result.ok) setError(result.error);
          }}
          onCancel={toList}
        />
      );
    }
  }
}

const styles = StyleSheet.create({
  list: { gap: 10, marginTop: 6 },
  row: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  main: { flex: 1, gap: 2 },
  name: { fontWeight: '600' },
  note: { marginTop: 12, textAlign: 'center' },
  error: { color: colors.danger },
});
