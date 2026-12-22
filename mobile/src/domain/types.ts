export type ColorId = 'roxo' | 'azul' | 'rosa' | 'laranja' | 'vermelho' | 'amarelo';

export type Card = { uid: string; label: string; color: ColorId; createdAt: number };

/** `balance` em centavos, como todo valor do domínio. */
export type Player = { uid: string; name: string; balance: number };

export type LogEntry =
  | { type: 'start'; at: number; amount: number; count: number }
  | { type: 'credit' | 'shortcut'; at: number; amount: number; to: string }
  | { type: 'debit'; at: number; amount: number; from: string }
  | { type: 'transfer'; at: number; amount: number; from: string; to: string }
  | { type: 'reset'; at: number; amount: number }
  /** `amount` é o saldo com que o jogador entrou ou saiu; na saída pode ser zero. */
  | { type: 'join'; at: number; amount: number; to: string }
  | { type: 'leave'; at: number; amount: number; from: string }
  | { type: 'rename'; at: number; from: string; to: string };

/** `log` do mais recente para o mais antigo. */
export type Game = { startedAt: number; players: Player[]; log: LogEntry[] };

export type RankingPlayer = { name: string; balance: number; color: ColorId | null };
export type Ranking = { endedAt: number; players: RankingPlayer[] };

export type Settings = { initialBalance: number; shortcutAmount: number; showBalances: boolean };

export type State = {
  version: 1;
  settings: Settings;
  cards: Card[];
  game: Game | null;
  lastRanking: Ranking | null;
};

/** Resultado de uma ação: o novo valor, ou a mensagem pronta para mostrar ao usuário. */
export type Result<T = State> = { ok: true; value: T } | { ok: false; error: string };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
