import { findCard } from './cards';
import { findPlayer, withLog } from './game';
import { messages } from './messages';
import { formatMoney, isPositiveAmount } from './money';
import { fail, type Game, type LogEntry, ok, type Result, type State } from './types';

/** Saldo, crédito e atalho: mensagem de recusa ou null para aceitar. */
export function validateInGame(state: State, uid: string): string | null {
  if (!uid) return messages.readFailed;
  if (!state.game) return messages.noGame;
  if (findPlayer(state, uid)) return null;
  const card = findCard(state, uid);
  return card ? messages.notInGame(card.label) : messages.cardNotRegistered;
}

/** Débito e primeira etapa da transferência. */
export function validatePayer(state: State, uid: string, amount: number): string | null {
  const error = validateInGame(state, uid);
  if (error) return error;
  const balance = findPlayer(state, uid)?.balance ?? 0;
  return balance < amount ? messages.insufficientFunds(formatMoney(balance)) : null;
}

/** Segunda etapa da transferência. */
export const validateReceiver = (state: State, payerUid: string, uid: string): string | null =>
  uid && uid === payerUid ? messages.samePayer : validateInGame(state, uid);

/** Aplica as variações de saldo e o registro no extrato em um único novo estado. */
function applyChanges(state: State, game: Game, changes: Record<string, number>, entry: LogEntry): Result {
  const players = game.players.map((player) => ({
    ...player,
    balance: player.balance + (changes[player.uid] ?? 0),
  }));
  return ok({ ...state, game: withLog({ ...game, players }, entry) });
}

function creditAs(type: 'credit' | 'shortcut', state: State, uid: string, amount: number, now: number): Result {
  if (!isPositiveAmount(amount)) return fail(messages.amountRequired);
  const player = findPlayer(state, uid);
  if (!state.game || !player) return fail(validateInGame(state, uid) ?? messages.noGame);
  return applyChanges(state, state.game, { [uid]: amount }, { type, at: now, amount, to: player.name });
}

export const credit = (state: State, uid: string, amount: number, now: number): Result =>
  creditAs('credit', state, uid, amount, now);

/** Crédito com o valor dos Ajustes. */
export const creditShortcut = (state: State, uid: string, now: number): Result =>
  creditAs('shortcut', state, uid, state.settings.shortcutAmount, now);

export function debit(state: State, uid: string, amount: number, now: number): Result {
  if (!isPositiveAmount(amount)) return fail(messages.amountRequired);
  const error = validatePayer(state, uid, amount);
  if (error) return fail(error);
  const player = findPlayer(state, uid);
  if (!state.game || !player) return fail(messages.noGame);
  return applyChanges(state, state.game, { [uid]: -amount }, { type: 'debit', at: now, amount, from: player.name });
}

/** Atômica: um único novo estado com os dois saldos, ou nenhum. */
export function transfer(state: State, fromUid: string, toUid: string, amount: number, now: number): Result {
  if (!isPositiveAmount(amount)) return fail(messages.amountRequired);
  const error = validatePayer(state, fromUid, amount) ?? validateReceiver(state, fromUid, toUid);
  if (error) return fail(error);
  const from = findPlayer(state, fromUid);
  const to = findPlayer(state, toUid);
  if (!state.game || !from || !to) return fail(messages.noGame);
  return applyChanges(
    state,
    state.game,
    { [fromUid]: -amount, [toUid]: amount },
    { type: 'transfer', at: now, amount, from: from.name, to: to.name },
  );
}

/** Reiniciar: todos os jogadores ficam com `amount`; jogadores e extrato continuam. */
export function resetBalances(state: State, amount: number, now: number): Result {
  if (!state.game) return fail(messages.noGame);
  if (!isPositiveAmount(amount)) return fail(messages.amountRequired);
  const players = state.game.players.map((player) => ({ ...player, balance: amount }));
  return ok({ ...state, game: withLog({ ...state.game, players }, { type: 'reset', at: now, amount }) });
}
