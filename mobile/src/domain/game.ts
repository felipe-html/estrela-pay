import { findCard } from './cards';
import { messages } from './messages';
import { type Game, type LogEntry, type Player, fail, ok, type Result, type State } from './types';

export const MAX_PLAYER_NAME_LENGTH = 30;
export const MAX_LOG_ENTRIES = 300;
export const MIN_PLAYERS = 2;

/** Jogadores sendo montados. Vive na tela: a partida atual só muda em `startGame`. */
export type LineupPlayer = { uid: string; name: string };
export type Lineup = readonly LineupPlayer[];

export const findPlayer = (state: State, uid: string): Player | null =>
  state.game?.players.find((player) => player.uid === uid) ?? null;

export const totalInGame = (game: Game): number =>
  game.players.reduce((sum, player) => sum + player.balance, 0);

export const withLog = (game: Game, entry: LogEntry): Game => ({
  ...game,
  log: [entry, ...game.log].slice(0, MAX_LOG_ENTRIES),
});

export const canPrepareGame = (state: State): boolean => state.cards.length >= MIN_PLAYERS;

/** Leitura da montagem: mensagem de recusa ou null para aceitar. */
export function validateLineupCard(state: State, lineup: Lineup, uid: string): string | null {
  if (!uid) return messages.readFailed;
  if (!findCard(state, uid)) return messages.lineupNotRegistered;
  if (lineup.some((player) => player.uid === uid)) return messages.lineupRepeatedCard;
  return null;
}

const cleanName = (name: string): string => name.trim().slice(0, MAX_PLAYER_NAME_LENGTH).trim();

const isNameTaken = (players: Lineup, name: string): boolean =>
  players.some((player) => player.name.toLowerCase() === name.toLowerCase());

/** Adiciona um jogador. Nome vazio vira `Jogador N`. */
export function addToLineup(state: State, lineup: Lineup, uid: string, rawName: string): Result<Lineup> {
  const cardError = validateLineupCard(state, lineup, uid);
  if (cardError) return fail(cardError);
  const name = cleanName(rawName) || `Jogador ${lineup.length + 1}`;
  if (isNameTaken(lineup, name)) return fail(messages.playerNameTaken);
  return ok([...lineup, { uid, name }]);
}

/** Mostra "Começar com N". */
export const canStartGame = (lineup: Lineup): boolean => lineup.length >= MIN_PLAYERS;

/** Todos os cartões cadastrados entraram: a partida começa sozinha. */
export const isLineupComplete = (state: State, lineup: Lineup): boolean =>
  canStartGame(lineup) && lineup.length === state.cards.length;

export function startGame(state: State, lineup: Lineup, now: number): Result {
  if (!canPrepareGame(state)) return fail(messages.needTwoCards);
  if (!canStartGame(lineup)) return fail(messages.needTwoPlayers);

  // Refaz a montagem para que nenhum chamador contorne as validações.
  let checked: Lineup = [];
  for (const player of lineup) {
    const result = addToLineup(state, checked, player.uid, player.name);
    if (!result.ok) return result;
    checked = result.value;
  }

  const amount = state.settings.initialBalance;
  const game: Game = {
    startedAt: now,
    players: checked.map((player) => ({ ...player, balance: amount })),
    log: [{ type: 'start', at: now, amount, count: checked.length }],
  };
  return ok({ ...state, game });
}

/** Há cartão cadastrado fora da partida atual. */
export const hasIdleCard = (state: State): boolean => state.cards.some((card) => !findPlayer(state, card.uid));

export const canRemovePlayer = (state: State): boolean => (state.game?.players.length ?? 0) > MIN_PLAYERS;

/** Entrada com a partida em andamento: mensagem de recusa ou null para aceitar. */
export const validateJoinCard = (state: State, uid: string): string | null =>
  state.game ? validateLineupCard(state, state.game.players, uid) : messages.noGame;

/** Entra com o saldo inicial. Nome vazio vira o primeiro `Jogador N` livre: quem saiu pode ter deixado buracos. */
export function addPlayer(state: State, uid: string, rawName: string, now: number): Result {
  const error = validateJoinCard(state, uid);
  if (error) return fail(error);
  if (!state.game) return fail(messages.noGame);
  const { players } = state.game;
  let name = cleanName(rawName);
  for (let n = players.length + 1; !name; n++) {
    if (!isNameTaken(players, `Jogador ${n}`)) name = `Jogador ${n}`;
  }
  if (isNameTaken(players, name)) return fail(messages.playerNameTaken);
  const amount = state.settings.initialBalance;
  const game = { ...state.game, players: [...players, { uid, name, balance: amount }] };
  return ok({ ...state, game: withLog(game, { type: 'join', at: now, amount, to: name }) });
}

/** O extrato mantém o nome antigo nos registros anteriores e anota a troca. */
export function renamePlayer(state: State, uid: string, rawName: string, now: number): Result {
  const player = findPlayer(state, uid);
  if (!state.game || !player) return fail(messages.noGame);
  const name = cleanName(rawName);
  if (!name) return fail(messages.playerNameRequired);
  if (name === player.name) return ok(state);
  const others = state.game.players.filter((item) => item.uid !== uid);
  if (isNameTaken(others, name)) return fail(messages.playerNameTaken);
  const players = state.game.players.map((item) => (item.uid === uid ? { ...item, name } : item));
  return ok({
    ...state,
    game: withLog({ ...state.game, players }, { type: 'rename', at: now, from: player.name, to: name }),
  });
}

/** O saldo sai do jogo junto com o jogador; o cartão continua cadastrado. */
export function removePlayer(state: State, uid: string, now: number): Result {
  const player = findPlayer(state, uid);
  if (!state.game || !player) return fail(messages.noGame);
  if (!canRemovePlayer(state)) return fail(messages.needTwoPlayers);
  const players = state.game.players.filter((item) => item.uid !== uid);
  return ok({
    ...state,
    game: withLog({ ...state.game, players }, { type: 'leave', at: now, amount: player.balance, from: player.name }),
  });
}
