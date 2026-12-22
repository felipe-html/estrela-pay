import { isRunningInExpoGo } from 'expo';
import { useEffect, useEffectEvent, useState } from 'react';
import { Vibration } from 'react-native';

import { createReader } from './create-reader';
import { SCAN_STATUS, type ScanStatus, startScan } from './scan';
import type { CardReader, ReaderAvailability } from './types';

export type { CardReader, ReaderAvailability } from './types';
export type { ScanStatus } from './scan';

let reader: CardReader | null = null;

export function getCardReader(): CardReader {
  reader ??= createReader({ isExpoGo: isRunningInExpoGo(), isDev: __DEV__ });
  return reader;
}

/** Estado do leitor para o cabeçalho e os Ajustes; null até a primeira resposta. */
export function useReaderAvailability(): ReaderAvailability | null {
  const [availability, setAvailability] = useState<ReaderAvailability | null>(null);
  useEffect(() => getCardReader().watchAvailability(setAvailability), []);
  return availability;
}

/**
 * Lê um cartão enquanto o componente estiver montado e libera o leitor ao desmontar.
 * Cada etapa de leitura deve ser uma montagem nova: use `key` ao encadear duas (transferência).
 */
export function useCardScan(options: {
  validate: (uid: string) => string | null;
  onAccept: (uid: string) => void;
  /** Intervalo antes de aceitar cartões; vale o da montagem. */
  pauseMs?: number;
}): ScanStatus {
  const [status, setStatus] = useState<ScanStatus>(SCAN_STATUS.starting);
  const validate = useEffectEvent(options.validate);
  const onAccept = useEffectEvent(options.onAccept);
  const [pauseMs] = useState(options.pauseMs);

  useEffect(() => {
    const scan = startScan({
      reader: getCardReader(),
      validate: (uid) => validate(uid),
      onAccept: (uid) => onAccept(uid),
      onStatus: setStatus,
      vibrate: (pattern) => Vibration.vibrate(pattern),
      pauseMs,
    });
    return scan.close;
  }, [pauseMs]);

  return status;
}
