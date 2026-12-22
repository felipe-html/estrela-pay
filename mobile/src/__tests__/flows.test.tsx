import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { BackHandler } from 'react-native';

import { defaultState, formatMoney, HIDDEN_MONEY, ok, reais, type State } from '@/domain';
import { ANA, balances, stateInGame, stateWithCards } from '@/domain/__tests__/helpers';
import { store } from '@/state';
import { createStore } from '@/state/store';

/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => true }));

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let backListeners: BackListener[] = [];

beforeEach(() => {
  backListeners = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    backListeners.push(listener);
    return { remove: () => void (backListeners = backListeners.filter((item) => item !== listener)) };
  });
});

/** Abre o app inteiro no Início com o estado pedido. */
async function openApp(state: State = defaultState()) {
  await store.hydrate();
  store.apply(() => ok(state));
  await renderRouter('./src/app');
  await waitFor(() => expect(screen.getAllByRole('tab')).toHaveLength(3));
}

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const goTo = (tab: RegExp) => act(async () => void fireEvent.press(screen.getByRole('tab', { name: tab })));
const typeAmount = async (digits: string) => {
  for (const digit of digits) await press(digit);
};
/** O Android entrega o botão voltar a quem se registrou por último. */
const androidBack = () => act(async () => void backListeners.at(-1)?.({} as never));
const backdrop = () => screen.queryByTestId('sheet-backdrop', { includeHiddenElements: true });
const expectText = (text: string | RegExp) => expect(screen.getAllByText(text).length).toBeGreaterThan(0);
/** A segunda leitura da transferência só começa depois de 2 segundos. */
const waitReceiverPause = () =>
  waitFor(() => expectText('Pronto! Aproxime o cartão do celular'), { timeout: 3000 });
const expectClosed = () => expect(backdrop()).toBeNull();
const money = (value: number) => formatMoney(reais(value));
const gameBalances = () => balances(store.getState());

const ALL_25K = { Ana: 2_500_000, Bruno: 2_500_000, Caio: 2_500_000, Duda: 2_500_000 };

describe('cartões', () => {
  test('cadastra seis cartões, cada um com sua cor, e impede o sétimo', async () => {
    await openApp();
    await goTo(/Cartões/);
    expectText('Nenhum cartão cadastrado');
    for (const color of ['Roxo', 'Azul', 'Rosa', 'Laranja', 'Vermelho', 'Amarelo']) {
      await press('Cadastrar cartão');
      await press('Cartão novo');
      expect(screen.getByLabelText('Apelido').props.value).toBe(`Cartão ${color}`);
      await press('Salvar');
      expectClosed();
      expectText('Cartão cadastrado');
    }
    expectText('6 de 6');
    expectText('As 6 cores estão em uso. Exclua um cartão para liberar uma cor.');
    expect(screen.getByRole('button', { name: 'Cadastrar cartão' })).toBeDisabled();
  });

  test('recusa cartão já cadastrado e continua esperando outro', async () => {
    await openApp(stateWithCards(1));
    await goTo(/Cartões/);
    await press('Cadastrar cartão');
    await press('Cartão Roxo');
    expectText('Já cadastrado como "Cartão Roxo"');
    await press('Cartão novo');
    expectText('Novo cartão');
  });

  test('apelido acompanha a cor até ser editado; erros aparecem no formulário', async () => {
    await openApp(stateWithCards(1));
    await goTo(/Cartões/);
    await press('Cadastrar cartão');
    await press('Cartão novo');
    expect(screen.getByRole('radio', { name: 'Roxo, em uso por Cartão Roxo' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('radio', { name: 'Vermelho' }));
    const field = () => screen.getByLabelText('Apelido');
    expect(field().props.value).toBe('Cartão Vermelho');

    await fireEvent.changeText(field(), '');
    await fireEvent.press(screen.getByRole('radio', { name: 'Amarelo' }));
    expect(field().props.value).toBe('');
    await press('Salvar');
    expectText('Informe um apelido');
    await fireEvent.changeText(field(), 'cartão roxo');
    await press('Salvar');
    expectText('Já existe um cartão com esse apelido');
    await press('Cancelar');
    expect(store.getState().cards).toHaveLength(1);
  });

  test('edita durante a partida, mas só exclui cartão fora dela', async () => {
    await openApp(stateInGame());
    await goTo(/Cartões/);
    await press('Editar Cartão Roxo');
    await fireEvent.changeText(screen.getByLabelText('Apelido'), 'Visa');
    await press('Salvar');
    expect(store.getState().cards[0]).toMatchObject({ uid: ANA, label: 'Visa', color: 'roxo' });

    await press('Excluir Visa');
    expectText('Cartão em uso na partida atual');
    expectClosed();

    await press('Excluir Cartão Amarelo');
    await press('Cancelar');
    expect(store.getState().cards).toHaveLength(6);
    await press('Excluir Cartão Amarelo');
    await press('Excluir');
    expectText('5 de 6');
  });
});

describe('nova partida', () => {
  test('com menos de dois cartões, avisa e abre a aba Cartões', async () => {
    await openApp(stateWithCards(1));
    await press('Nova partida');
    expectClosed();
    expectText('Cadastre pelo menos 2 cartões');
    expectText('1 de 6');
  });

  test('monta com recusas e começa com parte dos cartões', async () => {
    await openApp(stateWithCards(6));
    await press('Nova partida');
    expect(screen.queryByText('Cartão novo')).toBeNull();

    await press('Cartão Roxo');
    await fireEvent.changeText(screen.getByLabelText('Nome do jogador 1'), 'Jogador 2');
    await press('Adicionar');
    await press('Cartão Roxo');
    expectText('Esse cartão já está na partida');
    expect(screen.queryByRole('button', { name: /Começar com/ })).toBeNull();

    await press('Cartão Azul');
    await press('Adicionar'); // vazio viraria "Jogador 2", que já existe
    expectText('Já existe um jogador com esse nome');
    await press('Cancelar'); // volta à leitura do mesmo jogador
    expectText('Cartão do jogador 2');
    await press('Cartão Azul');
    await fireEvent.changeText(screen.getByLabelText('Nome do jogador 2'), 'Bruno');
    await fireEvent(screen.getByLabelText('Nome do jogador 2'), 'submitEditing');

    await press('Começar com 2');
    expectClosed();
    expectText('Partida iniciada com 2 jogadores');
    expect(gameBalances()).toEqual({ 'Jogador 2': 2_500_000, Bruno: 2_500_000 });
  });

  test('começa sozinha quando todos os cartões entram', async () => {
    await openApp(stateWithCards(2));
    await press('Nova partida');
    await press('Cartão Roxo');
    await press('Adicionar');
    await press('Cartão Azul');
    await press('Adicionar');
    expectClosed();
    expect(gameBalances()).toEqual({ 'Jogador 1': 2_500_000, 'Jogador 2': 2_500_000 });
  });

  test('a partida atual só é trocada quando a nova começa', async () => {
    const before = stateInGame();
    await openApp(before);
    await press('Nova partida');
    await press('Descartar e começar');
    await press('Cartão Roxo');
    await press('Adicionar');
    await androidBack();
    expectText('1 jogador(es) já adicionados serão descartados.');
    await press('Cancelar');
    expectText('Cartão do jogador 2');
    await press('Cancelar');
    await press('Sim, cancelar');
    expectClosed();
    expect(store.getState()).toBe(before);
  });
});

describe('operações', () => {
  test('critério de aceite 3: crédito, débito, transferência e atalho', async () => {
    await openApp(stateInGame());

    await press('Creditar');
    await typeAmount('1500');
    await press('Continuar');
    await press('Cartão Roxo');
    expectText(`+ ${money(1500)}`);
    expectText('Creditado para Ana');
    expectText(money(26_500));
    await press('OK');

    await press('Debitar');
    await typeAmount('350');
    await press('Continuar');
    await press('Cartão Azul');
    expectText('Debitado de Bruno');
    expectText(money(24_650));
    await press('OK');

    await press('Transferir');
    await press('3');
    await press('000');
    await press('Continuar');
    await press('Cartão Roxo');
    expectText('Cartão de quem recebe');
    await waitReceiverPause();
    await press('Cartão Rosa');
    expectText('Ana → Caio');
    await press('OK');

    await press(/^Atalho: creditar/);
    await press('Cartão Rosa');
    expectText(money(30_000));
    await press('OK');

    expectClosed();
    expect(gameBalances()).toEqual({ Ana: 2_350_000, Bruno: 2_465_000, Caio: 3_000_000, Duda: 2_500_000 });
    expectText(money(103_150));
    expectText('Atalho para Caio');
    expectText('Crédito para Ana');
    expectText('Débito de Bruno');

    // Critério de aceite 5: outra abertura do app encontra o mesmo estado.
    await store.flush();
    const reopened = createStore(AsyncStorage);
    await reopened.hydrate();
    expect(reopened.getState()).toEqual(store.getState());
  });

  test('recusa quem está fora da partida, saldo insuficiente e o mesmo cartão', async () => {
    const before = stateInGame();
    await openApp(before);

    await press('Debitar');
    await typeAmount('25001');
    await press('Continuar');
    await press('Cartão Vermelho');
    expectText('"Cartão Vermelho" não está nesta partida');
    expect(screen.queryByText('Cartão novo')).toBeNull();
    await press('Cartão Azul');
    expectText(`Saldo insuficiente (${money(25_000)})`);
    await press('Cancelar');

    await press('Transferir');
    await press('Somar ' + money(5000));
    await press('Continuar');
    await press('Cartão Azul');
    await press('Cartão Azul');
    expect(screen.queryByText('Esse é o cartão de quem paga. Aproxime o outro.')).toBeNull();
    await waitReceiverPause();
    await press('Cartão Azul');
    expectText('Esse é o cartão de quem paga. Aproxime o outro.');
    await press('Cancelar');

    expectClosed();
    expect(store.getState()).toBe(before);
  });

  test('botão voltar e toque fora equivalem a Cancelar', async () => {
    const before = stateInGame();
    await openApp(before);
    await press('Creditar');
    await typeAmount('10');
    await press('Continuar');
    await androidBack();
    expectClosed();

    await press('Debitar');
    const outside = backdrop();
    if (!outside) throw new Error('folha fechada');
    await fireEvent.press(outside);
    expectClosed();
    expect(store.getState()).toBe(before);
  });

  test('teclado: Continuar exige valor; apagar e limpar funcionam', async () => {
    await openApp(stateInGame());
    await press('Creditar');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
    await typeAmount('12');
    await press('Apagar');
    expectText(money(1));
    await press('Limpar');
    expectText(money(0));
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  });

  test('atalho com centavos soma corretamente', async () => {
    const state = stateInGame();
    await openApp({ ...state, settings: { ...state.settings, shortcutAmount: 200_050 } });
    await press(/^Atalho: creditar/);
    await press('Cartão Roxo');
    expectText(money(27_000.5));
  });

  test('saldos ocultos somem do Início, mas o resultado da operação continua visível', async () => {
    await openApp(stateInGame());
    await press('Ocultar saldos');
    expect(screen.getAllByText(HIDDEN_MONEY)).toHaveLength(5);
    await press('Creditar');
    await typeAmount('100');
    await press('Continuar');
    await press('Cartão Laranja');
    expectText(money(25_100));
  });

  test('reinicia todos com o valor escolhido, depois de confirmar', async () => {
    await openApp(stateInGame());
    await press('Reiniciar');
    expectText(money(25_000));
    await press('Reiniciar');
    await press('Cancelar');
    expect(gameBalances()).toEqual(ALL_25K);

    await press('Reiniciar');
    await press('Limpar');
    await typeAmount('9000');
    await press('Reiniciar');
    await press('Reiniciar');
    expect(gameBalances()).toEqual({ Ana: 900_000, Bruno: 900_000, Caio: 900_000, Duda: 900_000 });
    expectText('Jogo reiniciado');
  });
});

describe('editar jogadores', () => {
  test('muda o nome, remove e adiciona com a partida em andamento', async () => {
    await openApp(stateInGame());
    await press('Editar');

    await press('Mudar o nome de Ana');
    expect(screen.getByLabelText('Nome do jogador').props.value).toBe('Ana');
    await fireEvent.changeText(screen.getByLabelText('Nome do jogador'), 'Bruno');
    await press('Salvar');
    expectText('Já existe um jogador com esse nome');
    await fireEvent.changeText(screen.getByLabelText('Nome do jogador'), 'Bia');
    await press('Salvar');

    await press('Remover Bruno da partida');
    await press('Cancelar');
    expect(gameBalances()).toHaveProperty('Bruno');
    await press('Remover Bruno da partida');
    await press('Remover');

    await press('Adicionar cartão');
    await press('Cartão Roxo');
    expectText('Esse cartão já está na partida');
    await press('Cartão Vermelho');
    await fireEvent.changeText(screen.getByLabelText('Nome do novo jogador'), 'Eva');
    await press('Adicionar');
    await press('Fechar');

    expectClosed();
    expect(gameBalances()).toEqual({ Bia: 2_500_000, Caio: 2_500_000, Duda: 2_500_000, Eva: 2_500_000 });
    expectText('Ana agora é Bia');
    expectText('Bruno saiu da partida');
    expectText('Eva entrou na partida');
  });

  test('com 2 jogadores e sem cartões livres, só permite mudar o nome', async () => {
    await openApp(stateWithCards(2));
    await press('Nova partida');
    await press('Cartão Roxo');
    await press('Adicionar');
    await press('Cartão Azul');
    await press('Adicionar');
    await press('Editar');
    expect(screen.queryByRole('button', { name: /^Remover/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Adicionar cartão' })).toBeNull();
    expectText('Todos os cartões cadastrados já estão na partida.');
  });
});

test('encerrar mostra o ranking sem cartões ociosos e o guarda como última partida', async () => {
  await openApp(stateInGame());
  await press('Creditar');
  await typeAmount('100');
  await press('Continuar');
  await press('Cartão Laranja');
  await press('OK');

  await press('Ranking');
  expectText('Somente os 4 cartões desta partida.');
  expect(screen.getByLabelText(`1º lugar: Duda, ${money(25_100)}`)).toBeTruthy();
  expect(screen.getByLabelText(`2º lugar: Ana, ${money(25_000)}`)).toBeTruthy();
  await press('Voltar ao jogo');
  expect(store.getState().game).not.toBeNull();

  await press('Encerrar');
  await press('Encerrar partida');
  expectText('Nenhuma partida');
  expectText('Última partida');
  expectText('Duda');
});

describe('ajustes', () => {
  test('valores entram pelos centavos; zero restaura o anterior', async () => {
    await openApp();
    await goTo(/Ajustes/);
    const field = () => screen.getByLabelText('Valor do atalho, em reais');
    await fireEvent.changeText(field(), '200050');
    expect(field().props.value).toBe('2.000,50');
    await fireEvent(field(), 'blur');
    expect(store.getState().settings.shortcutAmount).toBe(200_050);
    expectText('Ajuste salvo');

    await fireEvent.changeText(field(), '');
    await fireEvent(field(), 'blur');
    expectText('Informe um valor maior que zero');
    expect(field().props.value).toBe('2.000,50');
  });

  test('apagar todos os dados pede confirmação e volta aos padrões', async () => {
    await openApp(stateInGame());
    await goTo(/Ajustes/);
    await press('Apagar todos os dados');
    await press('Cancelar');
    expect(store.getState().cards).toHaveLength(6);
    await press('Apagar todos os dados');
    await press('Apagar tudo');
    expect(store.getState()).toEqual(defaultState());
  });
});
