import { colorById, colorOwner, MAX_CARDS } from './colors';
import { messages } from './messages';
import { type Card, type ColorId, fail, ok, type Result, type State } from './types';
import { isRandomUid } from './uid';

export const MAX_LABEL_LENGTH = 24;

export const findCard = (state: State, uid: string): Card | null =>
  state.cards.find((card) => card.uid === uid) ?? null;

export const canAddCard = (state: State): boolean => state.cards.length < MAX_CARDS;

/** Apelido sugerido enquanto o usuário não digita o próprio. */
export const defaultLabel = (color: ColorId): string => `Cartão ${colorById(color)?.name ?? ''}`;

/** Leitura do cadastro: mensagem de recusa ou null para aceitar. */
export function validateNewCard(state: State, uid: string): string | null {
  if (!uid) return messages.readFailed;
  const existing = findCard(state, uid);
  if (existing) return messages.alreadyRegistered(existing.label);
  if (isRandomUid(uid)) return messages.randomUid;
  return null;
}

/** Formulário do cartão. Ao editar, `uid` é o do próprio cartão, que não conflita consigo. */
export function validateCardForm(state: State, uid: string, form: CardForm): string | null {
  const owner = colorOwner(state.cards, form.color, uid);
  if (owner) return messages.colorInUse(owner.label);
  const label = cleanLabel(form.label);
  if (!label) return messages.labelRequired;
  const taken = state.cards.some(
    (card) => card.uid !== uid && card.label.toLowerCase() === label.toLowerCase(),
  );
  return taken ? messages.labelTaken : null;
}

export type CardForm = { label: string; color: ColorId };

const cleanLabel = (label: string): string => label.trim().slice(0, MAX_LABEL_LENGTH).trim();

export function addCard(state: State, uid: string, form: CardForm, now: number): Result {
  if (!canAddCard(state)) return fail(messages.noFreeColor);
  const error = validateNewCard(state, uid) ?? validateCardForm(state, uid, form);
  if (error) return fail(error);
  const card: Card = { uid, label: cleanLabel(form.label), color: form.color, createdAt: now };
  return ok({ ...state, cards: [...state.cards, card] });
}

export function editCard(state: State, uid: string, form: CardForm): Result {
  if (!findCard(state, uid)) return fail(messages.cardNotRegistered);
  const error = validateCardForm(state, uid, form);
  if (error) return fail(error);
  return ok({
    ...state,
    cards: state.cards.map((card) =>
      card.uid === uid ? { ...card, label: cleanLabel(form.label), color: form.color } : card,
    ),
  });
}

/** Mensagem de recusa ou null. Consultar antes de pedir a confirmação. */
export function validateDeleteCard(state: State, uid: string): string | null {
  if (!findCard(state, uid)) return messages.cardNotRegistered;
  return state.game?.players.some((player) => player.uid === uid) ? messages.cardInGame : null;
}

export function deleteCard(state: State, uid: string): Result {
  const error = validateDeleteCard(state, uid);
  if (error) return fail(error);
  return ok({ ...state, cards: state.cards.filter((card) => card.uid !== uid) });
}
