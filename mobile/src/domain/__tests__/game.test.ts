import {
  addPlayer, addToLineup, canStartGame, credit, creditShortcut, currentRanking, debit, defaultState, finishGame,
  isLineupComplete, type Lineup, MAX_LOG_ENTRIES, parseState, reais, removePlayer, renamePlayer, resetBalances, setAmountSetting, setShowBalances, startGame,
  type State, totalInGame, transfer, validateInGame, validateJoinCard, validateLineupCard, validatePayer, validateReceiver,
} from '..';
import {
  ANA, balances, BRUNO, CAIO, errorOf, IDLE_1, IDLE_2, LINEUP, NOW, stateInGame, stateWithCards, unwrap,
} from './helpers';

const plain = (text: string | null) => text?.replace(/\u00a0/g, ' ');

/** Congela tudo: qualquer mutação acidental vira erro no teste. */
function freeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) Object.values(Object.freeze(value)).forEach(freeze);
  return value;
}

describe('nova partida', () => {
  const state = stateWithCards(3);

  test('recusas da leitura', () => {
    const lineup = unwrap(addToLineup(state, [], ANA, 'Ana'));
    expect(validateLineupCard(state, lineup, 'CA:FE:00:01')).toBe(
      'Cartão não cadastrado. Cadastre-o na aba Cartões.',
    );
    expect(validateLineupCard(state, lineup, ANA)).toBe('Esse cartão já está na partida');
    expect(validateLineupCard(state, lineup, BRUNO)).toBeNull();
  });

  test('nome vazio vira Jogador N; repetido é recusado, inclusive o automático', () => {
    expect(unwrap(addToLineup(state, [], ANA, '  '))).toEqual([{ uid: ANA, name: 'Jogador 1' }]);
    const lineup: Lineup = [{ uid: ANA, name: 'jogador 2' }];
    expect(errorOf(addToLineup(state, lineup, BRUNO, ''))).toBe('Já existe um jogador com esse nome');
    expect(errorOf(addToLineup(state, lineup, BRUNO, ' JOGADOR 2 '))).toBe('Já existe um jogador com esse nome');
    expect(unwrap(addToLineup(state, [], ANA, 'x'.repeat(50)))[0]?.name).toHaveLength(30);
  });

  test('começa a partir de 2 e completa quando todos os cartões entram', () => {
    const [one, two, three] = [LINEUP.slice(0, 1), LINEUP.slice(0, 2), LINEUP.slice(0, 3)];
    expect([one, two, three].map(canStartGame)).toEqual([false, true, true]);
    expect([one, two, three].map((lineup) => isLineupComplete(state, lineup))).toEqual([false, false, true]);
    expect(errorOf(startGame(state, one, NOW))).toBe('A partida precisa de pelo menos 2 jogadores');
    expect(errorOf(startGame(stateWithCards(1), one, NOW))).toBe('Cadastre pelo menos 2 cartões');
  });

  test('todos começam com o saldo inicial e o extrato registra o início', () => {
    const { game } = stateInGame();
    expect(game?.players.every((player) => player.balance === reais(25_000))).toBe(true);
    expect(game?.log).toEqual([{ type: 'start', at: NOW, amount: reais(25_000), count: 4 }]);
  });
});

test('critério 2: ociosos são recusados nas operações e ficam fora do ranking', () => {
  const state = stateInGame();
  expect(validateInGame(state, IDLE_1)).toBe('"Cartão Vermelho" não está nesta partida');
  expect(validatePayer(state, IDLE_1, 100)).toBe('"Cartão Vermelho" não está nesta partida');
  expect(validateReceiver(state, ANA, IDLE_2)).toBe('"Cartão Amarelo" não está nesta partida');
  expect(validateInGame(state, 'CA:FE:00:01')).toBe('Cartão não cadastrado');
  for (const result of [
    credit(state, IDLE_1, 100, NOW),
    creditShortcut(state, IDLE_1, NOW),
    debit(state, IDLE_1, 100, NOW),
    transfer(state, IDLE_1, ANA, 100, NOW),
    transfer(state, ANA, IDLE_1, 100, NOW),
  ]) {
    expect(errorOf(result)).toBe('"Cartão Vermelho" não está nesta partida');
  }
  expect(currentRanking(state).map((player) => player.name)).toEqual(['Ana', 'Bruno', 'Caio', 'Duda']);
});

test('critério 3: crédito, débito, transferência e atalho', () => {
  let state: State = freeze(stateInGame());
  state = freeze(unwrap(credit(state, ANA, reais(1_500), NOW)));
  state = freeze(unwrap(debit(state, BRUNO, reais(350), NOW)));
  state = freeze(unwrap(transfer(state, ANA, CAIO, reais(3_000), NOW)));
  state = freeze(unwrap(creditShortcut(state, CAIO, NOW)));

  expect(balances(state)).toEqual({
    Ana: reais(23_500), Bruno: reais(24_650), Caio: reais(30_000), Duda: reais(25_000),
  });
  expect(state.game && totalInGame(state.game)).toBe(reais(103_150));
  expect(state.game?.log).toEqual([
    { type: 'shortcut', at: NOW, amount: reais(2_000), to: 'Caio' },
    { type: 'transfer', at: NOW, amount: reais(3_000), from: 'Ana', to: 'Caio' },
    { type: 'debit', at: NOW, amount: reais(350), from: 'Bruno' },
    { type: 'credit', at: NOW, amount: reais(1_500), to: 'Ana' },
    { type: 'start', at: NOW, amount: reais(25_000), count: 4 },
  ]);
});

test('critério 4: acima do saldo é recusado sem alterar nada; o saldo exato é aceito', () => {
  const state = freeze(stateInGame());
  const over = reais(25_001);
  expect(plain(errorOf(debit(state, ANA, over, NOW)))).toBe('Saldo insuficiente (R$ 25.000)');
  expect(plain(errorOf(transfer(state, ANA, CAIO, over, NOW)))).toBe('Saldo insuficiente (R$ 25.000)');
  expect(balances(unwrap(debit(state, ANA, reais(25_000), NOW))).Ana).toBe(0);
  expect(balances(state).Ana).toBe(reais(25_000));
});

test('transferência para o mesmo cartão é recusada', () => {
  const state = stateInGame();
  const message = 'Esse é o cartão de quem paga. Aproxime o outro.';
  expect(validateReceiver(state, ANA, ANA)).toBe(message);
  expect(errorOf(transfer(state, ANA, ANA, 100, NOW))).toBe(message);
});

test('critério 6: atalho de R$ 2.000,50 soma os centavos', () => {
  let state = unwrap(setAmountSetting(stateInGame(), 'shortcutAmount', reais(2_000.5)));
  for (let i = 0; i < 3; i++) state = unwrap(creditShortcut(state, ANA, NOW));
  expect(balances(state).Ana).toBe(3_100_150);
});

test.each([0, -100, 0.5, Number.NaN])('valor inválido (%p) é recusado', (amount) => {
  const state = stateInGame();
  for (const result of [
    credit(state, ANA, amount, NOW),
    debit(state, ANA, amount, NOW),
    transfer(state, ANA, BRUNO, amount, NOW),
    resetBalances(state, amount, NOW),
    setAmountSetting(state, 'initialBalance', amount),
  ]) {
    expect(errorOf(result)).toBe('Informe um valor maior que zero');
  }
});

test('sem partida, as operações são recusadas', () => {
  const state = stateWithCards();
  for (const result of [
    credit(state, ANA, 100, NOW), debit(state, ANA, 100, NOW), resetBalances(state, 100, NOW), finishGame(state, NOW),
  ]) {
    expect(errorOf(result)).toBe('Comece uma partida primeiro');
  }
});

test('reiniciar iguala os saldos e mantém jogadores e extrato', () => {
  const before = unwrap(credit(stateInGame(), ANA, 100, NOW));
  const after = unwrap(resetBalances(before, reais(10_000), NOW));
  expect(new Set(Object.values(balances(after)))).toEqual(new Set([reais(10_000)]));
  expect(after.game?.log).toHaveLength(3);
  expect(after.game?.log[0]).toEqual({ type: 'reset', at: NOW, amount: reais(10_000) });
});

test('extrato guarda no máximo 300 registros, os mais recentes', () => {
  let state = stateInGame();
  for (let i = 1; i <= MAX_LOG_ENTRIES + 5; i++) state = unwrap(credit(state, ANA, i, NOW));
  expect(state.game?.log).toHaveLength(MAX_LOG_ENTRIES);
  expect(state.game?.log[0]).toMatchObject({ amount: MAX_LOG_ENTRIES + 5 });
});

test('ranking decrescente, empate na ordem de entrada, guardado ao encerrar', () => {
  const state = unwrap(credit(stateInGame(), CAIO, 100, NOW));
  const names = ['Caio', 'Ana', 'Bruno', 'Duda'];
  expect(currentRanking(state).map((player) => player.name)).toEqual(names);
  const ended = unwrap(finishGame(state, NOW + 1));
  expect(ended.game).toBeNull();
  expect(ended.cards).toEqual(state.cards);
  expect(ended.lastRanking?.endedAt).toBe(NOW + 1);
  expect(ended.lastRanking?.players.map((player) => player.name)).toEqual(names);
  expect(ended.lastRanking?.players[0]?.color).toBe('rosa');
});

test('ajustes não afetam a partida em andamento', () => {
  const state = unwrap(setAmountSetting(stateInGame(), 'initialBalance', reais(1)));
  expect(balances(state).Duda).toBe(reais(25_000));
  expect(unwrap(setShowBalances(state, false)).settings.showBalances).toBe(false);
  expect(defaultState().settings).toEqual({
    initialBalance: reais(25_000), shortcutAmount: reais(2_000), showBalances: true,
  });
});

describe('editar jogadores durante a partida', () => {
  const state = freeze(stateInGame());

  test('renomeia sem mexer no saldo nem nos registros antigos', () => {
    const paid = unwrap(credit(state, ANA, 100, NOW));
    const renamed = unwrap(renamePlayer(paid, ANA, ' Bia ', NOW));
    expect(balances(renamed)).toMatchObject({ Bia: reais(25_000) + 100 });
    expect(renamed.game?.log.slice(0, 2)).toEqual([
      { type: 'rename', at: NOW, from: 'Ana', to: 'Bia' },
      { type: 'credit', at: NOW, amount: 100, to: 'Ana' },
    ]);
    expect(errorOf(renamePlayer(state, ANA, ' ', NOW))).toBe('Informe um nome');
    expect(errorOf(renamePlayer(state, ANA, 'bruno', NOW))).toBe('Já existe um jogador com esse nome');
    expect(unwrap(renamePlayer(state, ANA, 'ANA', NOW)).game?.players[0]?.name).toBe('ANA');
    expect(unwrap(renamePlayer(state, ANA, 'Ana', NOW))).toBe(state);
  });

  test('remove com o saldo, mas nunca deixa menos de 2 jogadores', () => {
    const three = unwrap(removePlayer(state, ANA, NOW));
    expect(three.game && totalInGame(three.game)).toBe(reais(75_000));
    expect(three.game?.log[0]).toEqual({ type: 'leave', at: NOW, amount: reais(25_000), from: 'Ana' });
    expect(three.cards).toBe(state.cards);
    const two = unwrap(removePlayer(three, BRUNO, NOW));
    expect(errorOf(removePlayer(two, CAIO, NOW))).toBe('A partida precisa de pelo menos 2 jogadores');
  });

  test('adiciona cartão ocioso com o saldo inicial', () => {
    expect(validateJoinCard(state, ANA)).toBe('Esse cartão já está na partida');
    expect(validateJoinCard(state, 'CA:FE:00:01')).toBe('Cartão não cadastrado. Cadastre-o na aba Cartões.');
    expect(errorOf(addPlayer(state, IDLE_1, 'ana', NOW))).toBe('Já existe um jogador com esse nome');
    const joined = unwrap(addPlayer(state, IDLE_1, 'Eva', NOW));
    expect(balances(joined)).toMatchObject({ Eva: reais(25_000) });
    expect(joined.game?.log[0]).toEqual({ type: 'join', at: NOW, amount: reais(25_000), to: 'Eva' });
  });

  test('nome vazio pula os automáticos em uso', () => {
    const taken = unwrap(renamePlayer(state, ANA, 'Jogador 5', NOW));
    expect(unwrap(addPlayer(taken, IDLE_1, '', NOW)).game?.players.at(-1)?.name).toBe('Jogador 6');
  });

  test('os novos registros sobrevivem ao salvamento, inclusive saída com saldo zero', () => {
    let next = unwrap(debit(state, ANA, reais(25_000), NOW));
    next = unwrap(removePlayer(next, ANA, NOW));
    next = unwrap(renamePlayer(next, BRUNO, 'Bia', NOW));
    next = unwrap(addPlayer(next, IDLE_1, 'Eva', NOW));
    expect(parseState(JSON.stringify(next))).toEqual(next);
  });
});
