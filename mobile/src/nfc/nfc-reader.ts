import { AppState } from 'react-native';
// Somente tipos: some na compilação. Quem carrega a biblioteca é `create-reader.ts`.
import type * as NfcLibrary from 'react-native-nfc-manager';

import { normalizeUid } from '@/domain';

import type { CardReader, ReaderAvailability, ReaderHandlers, ReaderStatus } from './types';

type NfcLib = Pick<typeof NfcLibrary, 'default' | 'NfcEvents' | 'NfcAdapter'>;

type Session = {
  closed: boolean;
  registered: boolean;
  status: ReaderStatus;
  handlers: ReaderHandlers;
};

/** Erro nativo de `start()` quando o aparelho não tem adaptador NFC. */
const NO_ADAPTER = 'no nfc support';

/** Leitor real, em reader mode do Android. Só lê o UID; nada é gravado no cartão. */
export function createNfcReader({ default: manager, NfcEvents, NfcAdapter }: NfcLib): CardReader {
  // Sem checagem NDEF: basta o UID, e cartões MIFARE Classic servem em qualquer aparelho.
  const readerModeFlags =
    NfcAdapter.FLAG_READER_NFC_A |
    NfcAdapter.FLAG_READER_NFC_B |
    NfcAdapter.FLAG_READER_NFC_F |
    NfcAdapter.FLAG_READER_NFC_V |
    NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK;

  let active: Session | null = null;
  const watchers = new Set<() => void>();

  // Ligar e desligar são assíncronos no Android. Em fila, fechar uma leitura e abrir
  // outra em seguida nunca desliga a nova, e fechar no meio da ativação sempre libera.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (task: () => Promise<void>): void => {
    queue = queue.then(task).catch(() => {});
  };

  async function probe(): Promise<ReaderAvailability> {
    if (!(await manager.isSupported())) return 'unavailable';
    try {
      // Também registra o aviso de NFC ligado/desligado; repetir a chamada é seguro.
      await manager.start();
    } catch (error) {
      if (error instanceof Error && error.message === NO_ADAPTER) return 'unavailable';
      throw error;
    }
    return (await manager.isEnabled()) ? 'available' : 'disabled';
  }

  function setStatus(session: Session, status: ReaderStatus): void {
    if (session.closed) return;
    session.status = status;
    session.handlers.onStatus(status);
  }

  async function release(session: Session): Promise<void> {
    if (!session.registered) return;
    session.registered = false;
    await manager.unregisterTagEvent();
  }

  async function activate(session: Session): Promise<void> {
    if (session.closed) return;
    try {
      const availability = await probe();
      if (session.closed) return;
      if (availability !== 'available') {
        await release(session);
        setStatus(session, availability);
        return;
      }
      if (session.registered) return;

      manager.setEventListener(NfcEvents.DiscoverTag, (tag) => {
        if (session.closed) return;
        const uid = normalizeUid(tag?.id);
        if (uid) session.handlers.onUid(uid);
        else setStatus(session, 'readFailed');
      });
      // Antes do await: se falhar no meio ou a tela fechar, ainda assim desligamos.
      session.registered = true;
      await manager.registerTagEvent({ isReaderModeEnabled: true, readerModeFlags });
      setStatus(session, 'ready');
    } catch {
      await release(session).catch(() => {});
      setStatus(session, 'startFailed');
    }
  }

  function refresh(): void {
    watchers.forEach((notify) => notify());
    const session = active;
    if (!session) return;
    if (!session.registered) setStatus(session, 'starting');
    enqueue(() => activate(session));
  }

  // Cobre a volta dos ajustes do Android e também o NFC religado pela barra de atalhos.
  AppState.addEventListener('change', (state) => {
    if (state === 'active') refresh();
  });
  manager.setEventListener(NfcEvents.StateChanged, ({ state }) => {
    if (state === 'on' || state === 'off') refresh();
  });

  return {
    open(handlers) {
      if (active) close(active);
      const session: Session = { closed: false, registered: false, status: 'starting', handlers };
      active = session;
      setStatus(session, 'starting');
      enqueue(() => activate(session));
      return { close: () => close(session) };
    },

    watchAvailability(listener) {
      const notify = () => {
        probe()
          .catch((): ReaderAvailability => 'unavailable')
          .then((availability) => {
            if (watchers.has(notify)) listener(availability);
          });
      };
      watchers.add(notify);
      notify();
      return () => {
        watchers.delete(notify);
      };
    },

    async openSettings() {
      await manager.goToNfcSetting();
    },
  };

  function close(session: Session): void {
    if (session.closed) return;
    session.closed = true;
    if (active === session) {
      active = null;
      manager.setEventListener(NfcEvents.DiscoverTag, null);
    }
    enqueue(() => release(session));
  }
}
