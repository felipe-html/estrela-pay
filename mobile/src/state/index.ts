import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import * as domain from '@/domain';
import type { CardForm, Lineup, State } from '@/domain';

import { createStore } from './store';

export const store = createStore(AsyncStorage);

/**
 * Lê uma parte do estado. O seletor deve devolver algo que já existe no estado
 * (`s => s.cards`); listas ou objetos novos são calculados fora dele.
 */
export function useAppState<T>(selector: (state: State) => T): T {
  const read = () => selector(store.getState());
  return useSyncExternalStore(store.subscribe, read, read);
}

export const useHydrated = (): boolean =>
  useSyncExternalStore(store.subscribe, store.isHydrated, store.isHydrated);

/** Todas as mudanças de estado do app. Cada uma devolve o Result do domínio. */
export const actions = {
  addCard: (uid: string, form: CardForm) => store.apply((s) => domain.addCard(s, uid, form, Date.now())),
  editCard: (uid: string, form: CardForm) => store.apply((s) => domain.editCard(s, uid, form)),
  deleteCard: (uid: string) => store.apply((s) => domain.deleteCard(s, uid)),

  startGame: (lineup: Lineup) => store.apply((s) => domain.startGame(s, lineup, Date.now())),
  addPlayer: (uid: string, name: string) => store.apply((s) => domain.addPlayer(s, uid, name, Date.now())),
  renamePlayer: (uid: string, name: string) => store.apply((s) => domain.renamePlayer(s, uid, name, Date.now())),
  removePlayer: (uid: string) => store.apply((s) => domain.removePlayer(s, uid, Date.now())),
  finishGame: () => store.apply((s) => domain.finishGame(s, Date.now())),

  credit: (uid: string, amount: number) => store.apply((s) => domain.credit(s, uid, amount, Date.now())),
  creditShortcut: (uid: string) => store.apply((s) => domain.creditShortcut(s, uid, Date.now())),
  debit: (uid: string, amount: number) => store.apply((s) => domain.debit(s, uid, amount, Date.now())),
  transfer: (fromUid: string, toUid: string, amount: number) =>
    store.apply((s) => domain.transfer(s, fromUid, toUid, amount, Date.now())),
  resetBalances: (amount: number) => store.apply((s) => domain.resetBalances(s, amount, Date.now())),

  setAmountSetting: (key: domain.AmountSetting, cents: number) =>
    store.apply((s) => domain.setAmountSetting(s, key, cents)),
  setShowBalances: (show: boolean) => store.apply((s) => domain.setShowBalances(s, show)),
  wipe: () => store.apply(() => domain.ok(domain.defaultState())),
};
