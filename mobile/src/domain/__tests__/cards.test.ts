import {
  addCard, canAddCard, CARD_COLORS, defaultLabel, defaultState, deleteCard, editCard, firstFreeColor, validateNewCard,
} from '..';
import { ANA, balances, errorOf, IDLE_1, NOW, stateInGame, stateWithCards, unwrap } from './helpers';

const NEW_UID = 'CA:FE:00:01';

test('critério 1: seis cartões com cores diferentes; o sétimo é impedido', () => {
  const state = stateWithCards(6);
  expect(new Set(state.cards.map((card) => card.color)).size).toBe(6);
  expect(canAddCard(state)).toBe(false);
  expect(firstFreeColor(state.cards)).toBeNull();
  expect(errorOf(addCard(state, NEW_UID, { color: 'roxo', label: 'Sétimo' }, NOW))).toBe(
    'As 6 cores estão em uso. Exclua um cartão para liberar uma cor.',
  );
});

test('sugere a primeira cor livre e o apelido dela', () => {
  expect(firstFreeColor(defaultState().cards)).toBe('roxo');
  expect(firstFreeColor(stateWithCards(2).cards)).toBe('rosa');
  expect(defaultLabel('vermelho')).toBe('Cartão Vermelho');
  expect(CARD_COLORS).toHaveLength(6);
});

test('leitura do cadastro: recusas', () => {
  const state = stateWithCards(1);
  expect(validateNewCard(state, ANA)).toBe('Já cadastrado como "Cartão Roxo"');
  expect(validateNewCard(state, '08:12:34:56')).toBe(
    'Esse cartão muda de identificação a cada leitura e não pode ser usado.',
  );
  expect(validateNewCard(state, '')).toBe('Não consegui ler esse cartão. Afaste e aproxime de novo.');
  expect(validateNewCard(state, NEW_UID)).toBeNull();
});

test('formulário: apelido obrigatório e único, cor livre, até 24 caracteres', () => {
  const state = stateWithCards(1);
  const add = (label: string, color: 'roxo' | 'azul' = 'azul') => addCard(state, NEW_UID, { color, label }, NOW);
  expect(errorOf(add('   '))).toBe('Informe um apelido');
  expect(errorOf(add(' cartão ROXO '))).toBe('Já existe um cartão com esse apelido');
  expect(errorOf(add('Outro', 'roxo'))).toBe('Cor em uso por "Cartão Roxo"');
  expect(unwrap(add('x'.repeat(40))).cards[1]?.label).toHaveLength(24);
});

test('editar mantém o UID, funciona durante a partida e aceita o próprio apelido', () => {
  const state = stateInGame();
  const same = unwrap(editCard(state, ANA, { color: 'roxo', label: 'Cartão Roxo' }));
  expect(same.cards).toEqual(state.cards);
  const edited = unwrap(editCard(state, ANA, { color: 'roxo', label: 'Da casa' }));
  expect(edited.cards[0]).toMatchObject({ uid: ANA, label: 'Da casa' });
  expect(balances(edited)).toEqual(balances(state));
});

test('excluir libera a cor, exceto de cartão em jogo', () => {
  const state = stateInGame();
  expect(errorOf(deleteCard(state, ANA))).toBe('Cartão em uso na partida atual');
  expect(firstFreeColor(unwrap(deleteCard(state, IDLE_1)).cards)).toBe('vermelho');
});
