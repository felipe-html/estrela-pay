import { useState } from 'react';

import { Bold } from '@/components/text';
import { showToast } from '@/components/toast';
import {
  findPlayer,
  formatMoney,
  type Player,
  type Result,
  type State,
  validateInGame,
  validatePayer,
  validateReceiver,
} from '@/domain';
import { actions, store, useAppState } from '@/state';

import { AmountStep } from './steps/amount-step';
import { ConfirmStep } from './steps/confirm-step';
import { ResultStep } from './steps/result-step';
import { ScanStep } from './steps/scan-step';

type FlowProps = { onClose: () => void };

const inGame = (uid: string) => validateInGame(store.getState(), uid);

/**
 * Estado depois da operação. O cartão já foi validado na leitura; se ainda assim
 * o domínio recusar, nada mudou: avisa e fecha.
 */
function applied(result: Result, onClose: () => void): State | null {
  if (result.ok) return result.value;
  showToast(result.error);
  onClose();
  return null;
}

const newBalance = (player: Player) => ({ label: 'Novo saldo', value: formatMoney(player.balance) });

/** Crédito com o valor digitado ou, no atalho, com o valor dos Ajustes. */
export function CreditFlow({ shortcut = false, onClose }: FlowProps & { shortcut?: boolean }) {
  const shortcutAmount = useAppState((s) => s.settings.shortcutAmount);
  const [amount, setAmount] = useState<number | null>(shortcut ? shortcutAmount : null);
  const [player, setPlayer] = useState<Player | null>(null);

  if (amount === null) {
    return <AmountStep kicker="Crédito" title="Quanto creditar?" tone="credit" onConfirm={setAmount} onCancel={onClose} />;
  }
  if (!player) {
    return (
      <ScanStep
        kicker={shortcut ? 'Atalho' : 'Crédito'}
        title={`Creditar ${formatMoney(amount)}`}
        hint="Aproxime o cartão que vai receber."
        tone="credit"
        validate={inGame}
        onAccept={(uid) => {
          const state = applied(shortcut ? actions.creditShortcut(uid) : actions.credit(uid, amount), onClose);
          if (state) setPlayer(findPlayer(state, uid));
        }}
        onCancel={onClose}
      />
    );
  }
  return (
    <ResultStep
      tone="credit"
      icon="credit"
      title={`+ ${formatMoney(amount)}`}
      subtitle={`Creditado para ${player.name}`}
      rows={[newBalance(player)]}
      onClose={onClose}
    />
  );
}

export function DebitFlow({ onClose }: FlowProps) {
  const [amount, setAmount] = useState<number | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);

  if (amount === null) {
    return <AmountStep kicker="Débito" title="Quanto debitar?" tone="debit" onConfirm={setAmount} onCancel={onClose} />;
  }
  if (!player) {
    return (
      <ScanStep
        kicker="Débito"
        title={`Debitar ${formatMoney(amount)}`}
        hint="Aproxime o cartão que vai pagar."
        tone="debit"
        validate={(uid) => validatePayer(store.getState(), uid, amount)}
        onAccept={(uid) => {
          const state = applied(actions.debit(uid, amount), onClose);
          if (state) setPlayer(findPlayer(state, uid));
        }}
        onCancel={onClose}
      />
    );
  }
  return (
    <ResultStep
      tone="debit"
      icon="debit"
      title={`− ${formatMoney(amount)}`}
      subtitle={`Debitado de ${player.name}`}
      rows={[newBalance(player)]}
      onClose={onClose}
    />
  );
}

/** Tempo para afastar o cartão de quem paga antes de ler o de quem recebe. */
const RECEIVER_PAUSE_MS = 2000;

export function TransferFlow({ onClose }: FlowProps) {
  const [amount, setAmount] = useState<number | null>(null);
  const [payer, setPayer] = useState<Player | null>(null);
  const [done, setDone] = useState<{ from: Player; to: Player } | null>(null);

  if (amount === null) {
    return <AmountStep kicker="Transferência" title="Quanto transferir?" tone="transfer" onConfirm={setAmount} onCancel={onClose} />;
  }
  if (!payer) {
    return (
      <ScanStep
        key="payer"
        kicker="Transferência · 1/2"
        title="Cartão de quem paga"
        hint={
          <>
            Valor: <Bold>{formatMoney(amount)}</Bold>
          </>
        }
        tone="transfer"
        validate={(uid) => validatePayer(store.getState(), uid, amount)}
        onAccept={(uid) => setPayer(findPlayer(store.getState(), uid))}
        onCancel={onClose}
      />
    );
  }
  if (!done) {
    return (
      <ScanStep
        key="receiver"
        kicker="Transferência · 2/2"
        title="Cartão de quem recebe"
        hint={
          <>
            <Bold>{payer.name}</Bold> vai pagar <Bold>{formatMoney(amount)}</Bold>. Afaste o cartão e aproxime o de quem recebe.
          </>
        }
        tone="transfer"
        pauseMs={RECEIVER_PAUSE_MS}
        validate={(uid) => validateReceiver(store.getState(), payer.uid, uid)}
        onAccept={(uid) => {
          const state = applied(actions.transfer(payer.uid, uid, amount), onClose);
          const from = state && findPlayer(state, payer.uid);
          const to = state && findPlayer(state, uid);
          if (from && to) setDone({ from, to });
        }}
        onCancel={onClose}
      />
    );
  }
  return (
    <ResultStep
      tone="transfer"
      icon="transfer"
      title={formatMoney(amount)}
      subtitle={`${done.from.name} → ${done.to.name}`}
      rows={[done.from, done.to].map((player) => ({ label: player.name, value: formatMoney(player.balance) }))}
      onClose={onClose}
    />
  );
}

export function ResetFlow({ onClose }: FlowProps) {
  const initialBalance = useAppState((s) => s.settings.initialBalance);
  const count = useAppState((s) => s.game?.players.length ?? 0);
  const [amount, setAmount] = useState<number | null>(null);

  if (amount === null) {
    return (
      <AmountStep
        kicker="Reiniciar"
        title="Saldo de todos"
        hint={`Os ${count} jogadores da partida ficarão com este valor.`}
        tone="danger"
        initial={initialBalance}
        confirmLabel="Reiniciar"
        onConfirm={setAmount}
        onCancel={onClose}
      />
    );
  }
  return (
    <ConfirmStep
      title="Reiniciar o jogo?"
      message={
        <>
          Todos os {count} jogadores voltam para <Bold>{formatMoney(amount)}</Bold>. Os jogadores e cartões continuam os mesmos.
        </>
      }
      confirmLabel="Reiniciar"
      onConfirm={() => {
        const result = actions.resetBalances(amount);
        showToast(result.ok ? `Jogo reiniciado: ${formatMoney(amount)} para cada um` : result.error);
        onClose();
      }}
      onCancel={onClose}
    />
  );
}
