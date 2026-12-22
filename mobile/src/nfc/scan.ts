import { messages } from '@/domain';

import type { CardReader, ReaderStatus } from './types';

/** O que a linha de status mostra. */
export type ScanStatus = {
  message: string;
  isError: boolean;
  /** Mostrar o botão "Ativar NFC". */
  canOpenSettings: boolean;
};

const info = (message: string): ScanStatus => ({ message, isError: false, canOpenSettings: false });
const error = (message: string): ScanStatus => ({ message, isError: true, canOpenSettings: false });

export const SCAN_STATUS: Record<ReaderStatus, ScanStatus> = {
  starting: info('Ativando NFC…'),
  ready: info('Pronto! Aproxime o cartão do celular'),
  unavailable: error('Este aparelho não tem leitor NFC.'),
  disabled: { ...error('O NFC está desligado.'), canOpenSettings: true },
  readFailed: error(messages.readFailed),
  startFailed: error('Não consegui ativar o NFC. Cancele e tente de novo.'),
};

export const PAUSE_STATUS = info('Afaste o cartão e aguarde…');

export const VIBRATION_ACCEPTED = 80;
/** Espera, vibra, pausa, vibra: o Android trata o primeiro número como atraso. */
export const VIBRATION_REFUSED = [0, 60, 40, 60];

export type ScanOptions = {
  reader: CardReader;
  /** Mensagem de recusa ou null para aceitar. */
  validate: (uid: string) => string | null;
  onAccept: (uid: string) => void;
  onStatus: (status: ScanStatus) => void;
  vibrate: (pattern: number | number[]) => void;
  /** Intervalo inicial em que nenhum cartão é aceito nem recusado, para não reler o da etapa anterior. */
  pauseMs?: number;
};

/**
 * Leitura comum a todos os fluxos: recusa mantém o leitor esperando outro cartão;
 * o primeiro cartão aceito fecha o leitor e encerra a leitura.
 */
export function startScan({ reader, validate, onAccept, onStatus, vibrate, pauseMs = 0 }: ScanOptions): { close: () => void } {
  let done = false;
  let paused = pauseMs > 0;
  let isReady = false;
  let heldUid: string | null = null;
  // O leitor fica ligado na pausa: desligado, o próprio Android reagiria ao cartão encostado.
  const timer = paused ? setTimeout(resume, pauseMs) : undefined;

  const session = reader.open({
    onStatus(status) {
      if (done) return;
      if (paused && status === 'readFailed') return;
      isReady = status === 'ready';
      if (paused && isReady) {
        onStatus(PAUSE_STATUS);
        return;
      }
      if (status === 'readFailed') vibrate(VIBRATION_REFUSED);
      onStatus(SCAN_STATUS[status]);
    },
    onUid(uid) {
      if (done) return;
      if (paused) {
        heldUid = uid;
        return;
      }
      const refusal = validate(uid);
      if (refusal) {
        vibrate(VIBRATION_REFUSED);
        onStatus(error(refusal));
        return;
      }
      accept(uid);
    },
  });

  function accept(uid: string) {
    close();
    vibrate(VIBRATION_ACCEPTED);
    onAccept(uid);
  }

  function resume() {
    paused = false;
    if (isReady) onStatus(SCAN_STATUS.ready);
    // O leitor avisa uma vez por aproximação: quem encostou o cartão certo antes da hora não precisa repetir.
    if (heldUid && !validate(heldUid)) accept(heldUid);
  }

  function close() {
    if (done) return;
    done = true;
    clearTimeout(timer);
    session.close();
  }

  return { close };
}
