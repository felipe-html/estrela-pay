import { chooseReader, createReader } from '../create-reader';
import { unavailableReader } from '../unavailable-reader';

const mockNfcLoaded = jest.fn();
jest.mock('react-native-nfc-manager', () => {
  mockNfcLoaded();
  return {
    __esModule: true,
    default: { setEventListener: jest.fn() },
    NfcEvents: { DiscoverTag: 'tag', StateChanged: 'state' },
    NfcAdapter: {},
  };
});

// Em ordem: o primeiro caso que carrega a biblioteca precisa ser o do leitor real.
test.each([
  { isExpoGo: true, isDev: true, kind: 'test' },
  { isExpoGo: true, isDev: false, kind: 'none' },
  { isExpoGo: false, isDev: true, kind: 'nfc' },
  { isExpoGo: false, isDev: false, kind: 'nfc' },
])('Expo Go: $isExpoGo, desenvolvimento: $isDev → $kind', ({ kind, ...env }) => {
  expect(chooseReader(env)).toBe(kind);
  const reader = createReader(env);
  // O leitor de teste nunca aparece fora de Expo Go + desenvolvimento.
  expect(reader.TestControls !== undefined).toBe(kind === 'test');
  expect(reader === unavailableReader).toBe(kind === 'none');
  // No Expo Go, a biblioteca nativa não é sequer carregada.
  expect(mockNfcLoaded).toHaveBeenCalledTimes(env.isExpoGo ? 0 : 1);
});
