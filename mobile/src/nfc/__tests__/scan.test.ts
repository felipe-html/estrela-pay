import { PAUSE_STATUS, SCAN_STATUS, type ScanStatus, startScan, VIBRATION_ACCEPTED, VIBRATION_REFUSED } from '../scan';
import type { CardReader, ReaderHandlers } from '../types';

function setup(validate: (uid: string) => string | null, pauseMs?: number) {
  let handlers: ReaderHandlers | null = null;
  const closeReader = jest.fn();
  const reader: CardReader = {
    open(next) {
      handlers = next;
      next.onStatus('starting');
      return { close: closeReader };
    },
    watchAvailability: () => () => {},
    openSettings: async () => {},
  };
  const statuses: ScanStatus[] = [];
  const onAccept = jest.fn();
  const vibrate = jest.fn();
  const scan = startScan({ reader, validate, onAccept, vibrate, pauseMs, onStatus: (status) => statuses.push(status) });
  return { scan, statuses, onAccept, vibrate, closeReader, device: handlers as unknown as ReaderHandlers };
}

test('mensagens da especificação', () => {
  const { device, statuses } = setup(() => null);
  device.onStatus('ready');
  device.onStatus('unavailable');
  device.onStatus('disabled');
  device.onStatus('readFailed');
  expect(statuses.map((status) => status.message)).toEqual([
    'Ativando NFC…',
    'Pronto! Aproxime o cartão do celular',
    'Este aparelho não tem leitor NFC.',
    'O NFC está desligado.',
    'Não consegui ler esse cartão. Afaste e aproxime de novo.',
  ]);
  expect(statuses.map((status) => status.canOpenSettings)).toEqual([false, false, false, true, false]);
});

test('recusa mostra o erro, vibra duas vezes e continua esperando', () => {
  const { device, statuses, vibrate, onAccept, closeReader } = setup((uid) => (uid === 'AA' ? 'Recusado' : null));
  device.onUid('AA');
  expect(statuses.at(-1)).toEqual({ message: 'Recusado', isError: true, canOpenSettings: false });
  expect(vibrate).toHaveBeenLastCalledWith(VIBRATION_REFUSED);
  expect(closeReader).not.toHaveBeenCalled();

  device.onUid('BB');
  expect(vibrate).toHaveBeenLastCalledWith(VIBRATION_ACCEPTED);
  expect(onAccept).toHaveBeenCalledWith('BB');
  expect(closeReader).toHaveBeenCalledTimes(1);
});

test('aceita um único cartão, mesmo com aproximações seguidas', () => {
  const { device, onAccept } = setup(() => null);
  device.onUid('AA');
  device.onUid('AA');
  expect(onAccept).toHaveBeenCalledTimes(1);
});

test('cancelar libera o leitor e ignora o que chegar depois', () => {
  const { scan, device, onAccept, closeReader } = setup(() => null);
  scan.close();
  scan.close();
  device.onUid('AA');
  expect(onAccept).not.toHaveBeenCalled();
  expect(closeReader).toHaveBeenCalledTimes(1);
});

describe('pausa inicial', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const refuseAA = (uid: string) => (uid === 'AA' ? 'Recusado' : null);

  test('ignora em silêncio o cartão que continua encostado e depois volta ao normal', () => {
    const { device, statuses, vibrate, onAccept } = setup(refuseAA, 2000);
    device.onStatus('ready');
    device.onUid('AA');
    device.onStatus('readFailed');
    jest.advanceTimersByTime(1999);
    expect(statuses.at(-1)).toBe(PAUSE_STATUS);
    jest.advanceTimersByTime(1);
    expect(statuses.at(-1)).toBe(SCAN_STATUS.ready);
    expect(vibrate).not.toHaveBeenCalled();

    device.onUid('AA');
    expect(statuses.at(-1)?.message).toBe('Recusado');
    device.onUid('BB');
    expect(onAccept).toHaveBeenCalledWith('BB');
  });

  test('cartão certo encostado antes da hora é aceito só no fim da pausa', () => {
    const { device, onAccept } = setup(refuseAA, 2000);
    device.onStatus('ready');
    device.onUid('BB');
    jest.advanceTimersByTime(1999);
    expect(onAccept).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(onAccept).toHaveBeenCalledTimes(1);
  });

  test('NFC desligado continua avisado durante e depois da pausa', () => {
    const { device, statuses } = setup(() => null, 2000);
    device.onStatus('disabled');
    jest.advanceTimersByTime(2000);
    expect(statuses.at(-1)).toBe(SCAN_STATUS.disabled);
  });

  test('cancelar durante a pausa descarta o cartão lido', () => {
    const { scan, device, onAccept } = setup(() => null, 2000);
    device.onUid('BB');
    scan.close();
    jest.advanceTimersByTime(2000);
    expect(onAccept).not.toHaveBeenCalled();
  });
});
