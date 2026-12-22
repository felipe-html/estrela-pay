/** Dinheiro: sempre inteiro em centavos. Só a exibição conhece reais. */

/** Espaço não separável: impede que "R$" e o número quebrem em linhas diferentes. */
export const NBSP = '\u00a0';
export const HIDDEN_MONEY = `R$${NBSP}••••••`;
export const MAX_SETTING_DIGITS = 11;

export const reais = (value: number): number => Math.round(value * 100);

export const isPositiveAmount = (cents: number): boolean => Number.isSafeInteger(cents) && cents > 0;

const groupThousands = (integer: number): string =>
  String(integer).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Sempre com duas casas e sem símbolo, como nos Ajustes: `15.000,00`. */
export function formatDecimal(cents: number): string {
  const abs = Math.abs(cents);
  const sign = cents < 0 ? '-' : '';
  return `${sign}${groupThousands(Math.floor(abs / 100))},${String(abs % 100).padStart(2, '0')}`;
}

/** `R$ 15.000` sem centavos; `R$ 17.000,50` quando há. */
export function formatMoney(cents: number): string {
  const decimal = formatDecimal(Math.abs(cents));
  return `${cents < 0 ? '-' : ''}R$${NBSP}${cents % 100 === 0 ? decimal.slice(0, -3) : decimal}`;
}

/** Para o total e os cartões do Início, que obedecem ao botão do olho. */
export const formatBalance = (cents: number, showBalances: boolean): string =>
  showBalances ? formatMoney(cents) : HIDDEN_MONEY;

/** Campo dos Ajustes: os dígitos entram pelos centavos (`2500000` vira 25.000,00). */
export const parseSettingInput = (text: string): number =>
  Number(text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_SETTING_DIGITS));
