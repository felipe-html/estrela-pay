import type { Card, ColorId } from './types';

export type CardColor = {
  id: ColorId;
  name: string;
  hex: string;
  /** Cor do texto sobre a etiqueta. */
  on: string;
};

const WHITE = '#ffffff';
const DARK = '#14182b';

/** A ordem define a sugestão de cor para o próximo cartão. */
export const CARD_COLORS: readonly CardColor[] = [
  { id: 'roxo', name: 'Roxo', hex: '#7b3f9e', on: WHITE },
  { id: 'azul', name: 'Azul', hex: '#4fb3e8', on: DARK },
  { id: 'rosa', name: 'Rosa', hex: '#d63d8f', on: WHITE },
  { id: 'laranja', name: 'Laranja', hex: '#f08a24', on: WHITE },
  { id: 'vermelho', name: 'Vermelho', hex: '#d42a35', on: WHITE },
  { id: 'amarelo', name: 'Amarelo', hex: '#f2c230', on: DARK },
];

/** Uma cor por cartão: o limite de cartões é o número de cores. */
export const MAX_CARDS = CARD_COLORS.length;

export const isColorId = (value: unknown): value is ColorId =>
  CARD_COLORS.some((color) => color.id === value);

export const colorById = (id: ColorId | null): CardColor | null =>
  CARD_COLORS.find((color) => color.id === id) ?? null;

/** Cartão que já usa a cor, ignorando `exceptUid` (o cartão em edição). */
export const colorOwner = (cards: readonly Card[], color: ColorId, exceptUid?: string): Card | null =>
  cards.find((card) => card.color === color && card.uid !== exceptUid) ?? null;

export const firstFreeColor = (cards: readonly Card[]): ColorId | null =>
  CARD_COLORS.find((color) => !colorOwner(cards, color.id))?.id ?? null;
