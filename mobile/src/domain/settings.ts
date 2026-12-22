import { messages } from './messages';
import { isPositiveAmount } from './money';
import { fail, ok, type Result, type State } from './types';

export type AmountSetting = 'initialBalance' | 'shortcutAmount';

/** Recusado, o valor anterior continua no estado: a tela só precisa mostrá-lo de novo. */
export function setAmountSetting(state: State, key: AmountSetting, cents: number): Result {
  if (!isPositiveAmount(cents)) return fail(messages.amountRequired);
  return ok({ ...state, settings: { ...state.settings, [key]: cents } });
}

export const setShowBalances = (state: State, showBalances: boolean): Result =>
  ok({ ...state, settings: { ...state.settings, showBalances } });
