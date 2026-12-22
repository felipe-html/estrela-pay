import { findCard } from './cards';
import { messages } from './messages';
import { fail, ok, type RankingPlayer, type Result, type State } from './types';

/** Só quem está na partida, por saldo decrescente. Empate mantém a ordem de entrada. */
export const currentRanking = (state: State): RankingPlayer[] =>
  (state.game?.players ?? [])
    .map((player) => ({
      name: player.name,
      balance: player.balance,
      color: findCard(state, player.uid)?.color ?? null,
    }))
    .sort((a, b) => b.balance - a.balance);

export function finishGame(state: State, now: number): Result {
  if (!state.game) return fail(messages.noGame);
  return ok({ ...state, game: null, lastRanking: { endedAt: now, players: currentRanking(state) } });
}
