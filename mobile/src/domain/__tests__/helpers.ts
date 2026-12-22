import { addCard, CARD_COLORS, defaultLabel, defaultState, type Result, startGame, type State } from '..';

export const NOW = 1_700_000_000_000;
export const UIDS = ['A3:4F:12:9C', '04:A1:B2:C3:D4:E5:F6', '11:22:33:44', '55:66:77:88', '99:AA:BB:CC', 'DD:EE:FF:00'];
export const [ANA = '', BRUNO = '', CAIO = '', DUDA = '', IDLE_1 = '', IDLE_2 = ''] = UIDS;

export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`Recusado: ${result.error}`);
  return result.value;
}

export const errorOf = (result: Result<unknown>): string | null => (result.ok ? null : result.error);

export function stateWithCards(count = 6): State {
  return CARD_COLORS.slice(0, count).reduce(
    (state, color, i) =>
      unwrap(addCard(state, UIDS[i] ?? '', { color: color.id, label: defaultLabel(color.id) }, NOW)),
    defaultState(),
  );
}

export const LINEUP = [
  { uid: ANA, name: 'Ana' },
  { uid: BRUNO, name: 'Bruno' },
  { uid: CAIO, name: 'Caio' },
  { uid: DUDA, name: 'Duda' },
];

/** 6 cartões cadastrados, 4 na partida. */
export const stateInGame = (): State => unwrap(startGame(stateWithCards(), LINEUP, NOW));

export const balances = (state: State): Record<string, number> =>
  Object.fromEntries((state.game?.players ?? []).map((player) => [player.name, player.balance]));
