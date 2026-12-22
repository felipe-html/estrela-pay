import { credit, defaultState, finishGame, parseState, type State } from '@/domain';
import { ANA, balances, NOW, stateInGame } from '@/domain/__tests__/helpers';

import { createStore, type KeyValueStorage, STORAGE_KEY } from '../store';

function memoryStorage(initial?: string) {
  const data = new Map<string, string>(initial === undefined ? [] : [[STORAGE_KEY, initial]]);
  return {
    data,
    getItem: jest.fn(async (key: string) => data.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string): Promise<void> => {
      data.set(key, value);
    }),
  } satisfies KeyValueStorage & { data: Map<string, string> };
}

const corrupt = (change: (raw: any) => void, state: State = stateInGame()): State => {
  const raw = JSON.parse(JSON.stringify(state));
  change(raw);
  return parseState(JSON.stringify(raw));
};

let warn: jest.SpyInstance;
beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('persistência', () => {
  test('critério 5: fechar e reabrir mantém tudo', async () => {
    const storage = memoryStorage();
    const first = createStore(storage);
    await first.hydrate();
    first.apply(() => ({ ok: true, value: stateInGame() }));
    first.apply((s) => credit(s, ANA, 150_050, NOW));
    await first.flush();

    const reopened = createStore(storage);
    await reopened.hydrate();
    expect(reopened.getState()).toEqual(first.getState());
    expect(balances(reopened.getState()).Ana).toBe(2_650_050);
  });

  test('ação recusada não muda, não avisa e não grava', async () => {
    const storage = memoryStorage();
    const store = createStore(storage);
    await store.hydrate();
    const listener = jest.fn();
    store.subscribe(listener);
    const before = store.getState();
    expect(store.apply((s) => finishGame(s, NOW)).ok).toBe(false);
    expect(store.getState()).toBe(before);
    expect(listener).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  test('gravações lentas não se atropelam e a última vence', async () => {
    const storage = memoryStorage(JSON.stringify(stateInGame()));
    const pending: (() => void)[] = [];
    storage.setItem.mockImplementation(
      (key, value) =>
        new Promise<void>((resolve) => {
          pending.push(() => {
            storage.data.set(key, value);
            resolve();
          });
        }),
    );
    const store = createStore(storage);
    await store.hydrate();
    for (let i = 0; i < 3; i++) store.apply((s) => credit(s, ANA, 100, NOW));
    expect(pending).toHaveLength(1);
    const flushed = store.flush();
    pending[0]?.();
    await new Promise(setImmediate);
    expect(pending).toHaveLength(2);
    pending[1]?.();
    await flushed;
    expect(parseState(storage.data.get(STORAGE_KEY) ?? null)).toEqual(store.getState());
  });

  test('falha ao gravar não trava, e a próxima mudança grava tudo', async () => {
    const storage = memoryStorage(JSON.stringify(stateInGame()));
    storage.setItem.mockRejectedValueOnce(new Error('disco cheio'));
    const store = createStore(storage);
    await store.hydrate();
    store.apply((s) => credit(s, ANA, 100, NOW));
    await store.flush();
    expect(warn).toHaveBeenCalled();
    store.apply((s) => credit(s, ANA, 100, NOW));
    await store.flush();
    expect(balances(parseState(storage.data.get(STORAGE_KEY) ?? null)).Ana).toBe(2_500_200);
  });

  test('falha ao ler começa com os padrões', async () => {
    const storage = memoryStorage();
    storage.getItem.mockRejectedValueOnce(new Error('ilegível'));
    const store = createStore(storage);
    await store.hydrate();
    expect(store.isHydrated()).toBe(true);
    expect(store.getState()).toEqual(defaultState());
  });

  test('usar antes de carregar é erro de programação', () => {
    expect(() => createStore(memoryStorage()).apply((s) => finishGame(s, NOW))).toThrow();
  });
});

describe('dados corrompidos', () => {
  test.each([null, '', '{', 'null', '[]', '42', '"x"', '{"version":99}', '{}'])('%p vira os padrões', (json) => {
    expect(parseState(json)).toEqual(defaultState());
  });

  test('partes ruins não derrubam as boas', () => {
    const state = stateInGame();
    const parsed = corrupt((raw) => {
      raw.settings = { initialBalance: -1, shortcutAmount: 'x', showBalances: false };
      raw.lastRanking = { endedAt: 'ontem' };
      raw.game.log.push({ type: 'inventado', at: 1, amount: 1 }, null);
    });
    expect(parsed.settings).toEqual({ ...defaultState().settings, showBalances: false });
    expect(parsed.cards).toEqual(state.cards);
    expect(parsed.game).toEqual(state.game);
    expect(parsed.lastRanking).toBeNull();
  });

  test.each([-1, 10.5, null, '100'])('saldo %p descarta a partida e mantém os cartões', (balance) => {
    const parsed = corrupt((raw) => {
      raw.game.players[0].balance = balance;
    });
    expect(parsed.game).toBeNull();
    expect(parsed.cards).toHaveLength(6);
  });

  test('cartões: UID repetido sai; cor inválida ou repetida recebe a primeira livre', () => {
    const parsed = corrupt((raw) => {
      raw.game = null;
      raw.cards = [raw.cards[0], raw.cards[0], { ...raw.cards[1], color: 'roxo' }, { ...raw.cards[2], color: 'cinza' }, 7];
    });
    expect(parsed.cards.map((card) => card.color)).toEqual(['roxo', 'azul', 'rosa']);
  });
});
