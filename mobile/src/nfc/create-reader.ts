/* eslint-disable @typescript-eslint/no-require-imports -- carregamento condicional, explicado em createReader */
import type { CardReader } from './types';
import { unavailableReader } from './unavailable-reader';

export type ReaderKind = 'nfc' | 'test' | 'none';

/**
 * Expo Go não tem o código nativo do NFC: carregar a biblioteca ali quebra o app.
 * O leitor de teste exige Expo Go **e** desenvolvimento; um build do EAS nunca o usa.
 */
export function chooseReader(env: { isExpoGo: boolean; isDev: boolean }): ReaderKind {
  if (!env.isExpoGo) return 'nfc';
  return env.isDev ? 'test' : 'none';
}

export function createReader(env: { isExpoGo: boolean; isDev: boolean }): CardReader {
  const kind = chooseReader(env);

  // Os `require` ficam dentro das condições de propósito: cada leitor só é avaliado se escolhido.
  if (kind === 'nfc') {
    const { createNfcReader } = require('./nfc-reader') as typeof import('./nfc-reader');
    return createNfcReader(require('react-native-nfc-manager'));
  }

  // `__DEV__` literal: o Metro elimina este bloco, e o módulo de teste, dos builds de release.
  if (__DEV__ && kind === 'test') {
    try {
      const { createTestReader } = require('./expo-go-test-reader') as {
        createTestReader: () => CardReader;
      };
      return createTestReader();
    } catch {
      // Arquivo apagado: segue sem leitor.
    }
  }

  return unavailableReader;
}
