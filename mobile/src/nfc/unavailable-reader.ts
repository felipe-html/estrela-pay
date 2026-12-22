import type { CardReader } from './types';

/** Expo Go fora de desenvolvimento: não há leitor nenhum. */
export const unavailableReader: CardReader = {
  open(handlers) {
    handlers.onStatus('unavailable');
    return { close: () => {} };
  },
  watchAvailability(listener) {
    listener('unavailable');
    return () => {};
  },
  openSettings: async () => {},
};
