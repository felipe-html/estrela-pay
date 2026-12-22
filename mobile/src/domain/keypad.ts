/** Teclado das operações: texto de dígitos em reais inteiros, sem zeros à esquerda. */
export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'backspace'] as const;
export type KeypadKey = (typeof KEYPAD_KEYS)[number];

/** Atalhos de soma, em reais. */
export const KEYPAD_CHIPS = [100, 500, 1000, 2000, 5000] as const;

const MAX_DIGITS = 9;
const MAX_REAIS = 10 ** MAX_DIGITS - 1;

export function pressKey(digits: string, key: KeypadKey): string {
  if (key === 'backspace') return digits.slice(0, -1);
  const next = digits + key;
  return next.length <= MAX_DIGITS ? next.replace(/^0+/, '') : digits;
}

export const addChip = (digits: string, amountInReais: number): string =>
  String(Math.min(MAX_REAIS, Number(digits) + amountInReais));

export const digitsToCents = (digits: string): number => Number(digits) * 100;

/** Preenche o teclado com um valor existente, descartando os centavos. */
export const centsToDigits = (cents: number): string => {
  const integer = Math.min(MAX_REAIS, Math.floor(cents / 100));
  return integer > 0 ? String(integer) : '';
};
