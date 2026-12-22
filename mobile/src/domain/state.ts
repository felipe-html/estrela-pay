import { firstFreeColor, isColorId, colorOwner, MAX_CARDS } from './colors';
import { MAX_LOG_ENTRIES, MIN_PLAYERS } from './game';
import { isPositiveAmount } from './money';
import type { Card, Game, LogEntry, Player, Ranking, RankingPlayer, Settings, State } from './types';
import { normalizeUid } from './uid';

export const STATE_VERSION = 1;

export const defaultState = (): State => ({
  version: STATE_VERSION,
  settings: { initialBalance: 2_500_000, shortcutAmount: 200_000, showBalances: true },
  cards: [],
  game: null,
  lastRanking: null,
});

type Raw = Record<string, unknown>;

const isObject = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;
const isTime = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isBalance = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const isAmount = (value: unknown): value is number => typeof value === 'number' && isPositiveAmount(value);

/**
 * Reconstrói o estado a partir do JSON salvo, sem nunca lançar erro.
 * Aproveita o que estiver íntegro e troca o resto pelo padrão. Uma partida com
 * jogador inválido é descartada inteira: saldos pela metade enganariam a mesa.
 */
export function parseState(json: string | null): State {
  const defaults = defaultState();
  let raw: unknown;
  try {
    raw = json === null ? null : JSON.parse(json);
  } catch {
    return defaults;
  }
  // Versões futuras entram aqui: converter `raw` até STATE_VERSION antes de validar.
  if (!isObject(raw) || raw.version !== STATE_VERSION) return defaults;
  return {
    version: STATE_VERSION,
    settings: parseSettings(raw.settings, defaults.settings),
    cards: parseCards(raw.cards),
    game: parseGame(raw.game),
    lastRanking: parseRanking(raw.lastRanking),
  };
}

function parseSettings(raw: unknown, defaults: Settings): Settings {
  if (!isObject(raw)) return defaults;
  return {
    initialBalance: isAmount(raw.initialBalance) ? raw.initialBalance : defaults.initialBalance,
    shortcutAmount: isAmount(raw.shortcutAmount) ? raw.shortcutAmount : defaults.shortcutAmount,
    showBalances: typeof raw.showBalances === 'boolean' ? raw.showBalances : defaults.showBalances,
  };
}

function parseCards(raw: unknown): Card[] {
  const cards: Card[] = [];
  const withoutColor: Omit<Card, 'color'>[] = [];
  const seen = new Set<string>();
  for (const item of asArray(raw)) {
    if (!isObject(item) || !isText(item.label)) continue;
    const uid = normalizeUid(item.uid);
    if (!uid || seen.has(uid)) continue;
    seen.add(uid);
    const card = { uid, label: item.label, createdAt: isTime(item.createdAt) ? item.createdAt : 0 };
    if (isColorId(item.color) && !colorOwner(cards, item.color)) cards.push({ ...card, color: item.color });
    else withoutColor.push(card);
  }
  // Cor inválida ou repetida: recebe a primeira livre.
  for (const card of withoutColor) {
    const color = firstFreeColor(cards);
    if (color) cards.push({ ...card, color });
  }
  return cards.slice(0, MAX_CARDS);
}

function parseGame(raw: unknown): Game | null {
  if (!isObject(raw) || !isTime(raw.startedAt)) return null;
  const items = asArray(raw.players);
  const players: Player[] = [];
  for (const item of items) {
    if (!isObject(item) || !isText(item.name) || !isBalance(item.balance)) return null;
    const uid = normalizeUid(item.uid);
    if (!uid || players.some((player) => player.uid === uid)) return null;
    players.push({ uid, name: item.name, balance: item.balance });
  }
  if (players.length < MIN_PLAYERS) return null;
  const log = asArray(raw.log).filter(isLogEntry).slice(0, MAX_LOG_ENTRIES);
  return { startedAt: raw.startedAt, players, log };
}

function isLogEntry(raw: unknown): raw is LogEntry {
  if (!isObject(raw) || !isTime(raw.at)) return false;
  if (raw.type === 'rename') return isText(raw.from) && isText(raw.to);
  if (raw.type === 'leave') return isBalance(raw.amount) && isText(raw.from);
  if (!isAmount(raw.amount)) return false;
  switch (raw.type) {
    case 'start':
      return isBalance(raw.count);
    case 'credit':
    case 'shortcut':
    case 'join':
      return isText(raw.to);
    case 'debit':
      return isText(raw.from);
    case 'transfer':
      return isText(raw.from) && isText(raw.to);
    case 'reset':
      return true;
    default:
      return false;
  }
}

function parseRanking(raw: unknown): Ranking | null {
  if (!isObject(raw) || !isTime(raw.endedAt)) return null;
  const players: RankingPlayer[] = [];
  for (const item of asArray(raw.players)) {
    if (!isObject(item) || !isText(item.name) || !isBalance(item.balance)) return null;
    players.push({ name: item.name, balance: item.balance, color: isColorId(item.color) ? item.color : null });
  }
  return players.length > 0 ? { endedAt: raw.endedAt, players } : null;
}
