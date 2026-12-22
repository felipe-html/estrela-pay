import { AppState } from 'react-native';

import { createNfcReader } from '../nfc-reader';
import type { ReaderStatus } from '../types';

const settle = async () => {
  for (let i = 0; i < 30; i++) await Promise.resolve();
};

const FLAGS = {
  FLAG_READER_NFC_A: 0x1, FLAG_READER_NFC_B: 0x2, FLAG_READER_NFC_F: 0x4, FLAG_READER_NFC_V: 0x8,
  FLAG_READER_SKIP_NDEF_CHECK: 0x80,
};

function setup({ supported = true, enabled = true } = {}) {
  const listeners: Record<string, ((payload: any) => void) | null> = {};
  const device = { supported, enabled, readerOn: false };
  const manager = {
    start: jest.fn(async () => {}),
    isSupported: jest.fn(async () => device.supported),
    isEnabled: jest.fn(async () => device.enabled),
    registerTagEvent: jest.fn(async (_options: unknown) => {
      device.readerOn = true;
    }),
    unregisterTagEvent: jest.fn(async () => {
      device.readerOn = false;
    }),
    goToNfcSetting: jest.fn(async () => true),
    setEventListener: (name: string, listener: ((payload: any) => void) | null) => {
      listeners[name] = listener;
    },
  };
  let appStateListener: (state: string) => void = () => {};
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListener = listener as (state: string) => void;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  const reader = createNfcReader({
    default: manager,
    NfcEvents: { DiscoverTag: 'tag', StateChanged: 'state' },
    NfcAdapter: FLAGS,
  } as unknown as Parameters<typeof createNfcReader>[0]);

  const open = () => {
    const statuses: ReaderStatus[] = [];
    const uids: string[] = [];
    const session = reader.open({ onStatus: (s) => statuses.push(s), onUid: (uid) => uids.push(uid) });
    return { statuses, uids, ...session };
  };
  return {
    device, manager, reader, open,
    tag: (id?: string) => listeners.tag?.({ id }),
    nfcState: (state: string) => listeners.state?.({ state }),
    foreground: () => appStateListener('active'),
  };
}

afterEach(() => jest.restoreAllMocks());

test('liga em reader mode A/B/F/V sem NDEF e entrega o UID normalizado', async () => {
  const { open, manager, tag } = setup();
  const scan = open();
  await settle();
  expect(scan.statuses).toEqual(['starting', 'ready']);
  expect(manager.registerTagEvent).toHaveBeenCalledWith({ isReaderModeEnabled: true, readerModeFlags: 0x8f });
  tag('a34f129c');
  expect(scan.uids).toEqual(['A3:4F:12:9C']);
});

test('sem UID é falha de leitura e o leitor continua ligado', async () => {
  const { open, tag, device } = setup();
  const scan = open();
  await settle();
  tag(undefined);
  expect(scan.statuses.at(-1)).toBe('readFailed');
  expect(device.readerOn).toBe(true);
  tag('11223344');
  expect(scan.uids).toEqual(['11:22:33:44']);
});

test('aparelho sem NFC, pelo recurso ou pelo adaptador', async () => {
  const first = setup({ supported: false });
  const scan = first.open();
  await settle();
  expect(scan.statuses.at(-1)).toBe('unavailable');
  expect(first.manager.registerTagEvent).not.toHaveBeenCalled();

  const second = setup();
  second.manager.start.mockRejectedValue(new Error('no nfc support'));
  const other = second.open();
  await settle();
  expect(other.statuses.at(-1)).toBe('unavailable');
});

test.each(['volta dos ajustes', 'NFC religado com o app aberto'])('desligado retoma sozinho: %s', async (how) => {
  const { open, device, foreground, nfcState, reader, manager } = setup({ enabled: false });
  const scan = open();
  await settle();
  expect(scan.statuses).toEqual(['starting', 'disabled']);
  await reader.openSettings();
  expect(manager.goToNfcSetting).toHaveBeenCalled();
  device.enabled = true;
  if (how === 'volta dos ajustes') foreground();
  else nfcState('on');
  await settle();
  expect(scan.statuses.at(-1)).toBe('ready');
  expect(device.readerOn).toBe(true);
});

test('desligar o NFC durante a leitura avisa e libera', async () => {
  const { open, device, nfcState } = setup();
  const scan = open();
  await settle();
  device.enabled = false;
  nfcState('off');
  await settle();
  expect(scan.statuses.at(-1)).toBe('disabled');
  expect(device.readerOn).toBe(false);
});

test('voltar ao app com o leitor pronto não o religa', async () => {
  const { open, manager, foreground } = setup();
  const scan = open();
  await settle();
  foreground();
  await settle();
  expect(manager.registerTagEvent).toHaveBeenCalledTimes(1);
  expect(scan.statuses).toEqual(['starting', 'ready']);
});

test('falha ao ligar é informada, libera e tenta de novo ao voltar', async () => {
  const { open, manager, foreground } = setup();
  manager.registerTagEvent.mockRejectedValueOnce(new Error('falhou'));
  const scan = open();
  await settle();
  expect(scan.statuses.at(-1)).toBe('startFailed');
  expect(manager.unregisterTagEvent).toHaveBeenCalledTimes(1);
  foreground();
  await settle();
  expect(scan.statuses.at(-1)).toBe('ready');
});

test('fechar libera em qualquer ponto da ativação e silencia a sessão', async () => {
  for (let steps = 0; steps < 15; steps++) {
    const { open, device, tag } = setup();
    const scan = open();
    for (let i = 0; i < steps; i++) await Promise.resolve();
    scan.close();
    scan.close();
    const seen = scan.statuses.length;
    await settle();
    tag('11223344');
    expect(device.readerOn).toBe(false);
    expect(scan.statuses).toHaveLength(seen);
    expect(scan.uids).toEqual([]);
  }
});

test('fechar e abrir em seguida deixa a nova leitura ligada', async () => {
  const { open, device, tag } = setup();
  const first = open();
  await settle();
  first.close();
  const second = open();
  await settle();
  expect(device.readerOn).toBe(true);
  tag('11223344');
  expect(first.uids).toEqual([]);
  expect(second.uids).toEqual(['11:22:33:44']);
  second.close();
  await settle();
  expect(device.readerOn).toBe(false);
});

test('acompanha a disponibilidade até cancelar', async () => {
  const { reader, device, nfcState } = setup();
  const seen: string[] = [];
  const stop = reader.watchAvailability((availability) => seen.push(availability));
  await settle();
  device.enabled = false;
  nfcState('off');
  await settle();
  stop();
  nfcState('on');
  await settle();
  expect(seen).toEqual(['available', 'disabled']);
});
