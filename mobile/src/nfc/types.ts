import type { ComponentType } from 'react';

export type ReaderAvailability = 'available' | 'disabled' | 'unavailable';

/**
 * - `starting`: ligando
 * - `ready`: esperando um cartão
 * - `unavailable`: aparelho sem NFC
 * - `disabled`: NFC desligado; volta sozinho para `ready` quando o usuário religa
 * - `readFailed`: aproximação sem UID legível; o leitor continua ligado
 * - `startFailed`: o Android recusou ligar o leitor; tenta de novo quando o app volta ao primeiro plano
 */
export type ReaderStatus = 'starting' | 'ready' | 'unavailable' | 'disabled' | 'readFailed' | 'startFailed';

export type ReaderHandlers = {
  onStatus: (status: ReaderStatus) => void;
  /** UID normalizado, uma vez por aproximação, até a sessão ser fechada. */
  onUid: (uid: string) => void;
};

export type ReaderSession = {
  /** Libera o leitor. Pode ser chamado a qualquer momento e mais de uma vez. */
  close: () => void;
};

export type SimulatedCard = { uid: string; label: string };

export type CardReader = {
  /** Só uma sessão por vez: abrir outra fecha a anterior. */
  open: (handlers: ReaderHandlers) => ReaderSession;
  /** Informa a disponibilidade agora e a cada mudança. Devolve o cancelamento. */
  watchAvailability: (listener: (availability: ReaderAvailability) => void) => () => void;
  openSettings: () => Promise<void>;
  /**
   * Botões que simulam aproximações. Só o leitor de teste do Expo Go define.
   * `allowNew` oferece um cartão desconhecido: só no cadastro.
   */
  TestControls?: ComponentType<{ cards: readonly SimulatedCard[]; allowNew: boolean }>;
};
