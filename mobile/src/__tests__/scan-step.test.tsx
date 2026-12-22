import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Vibration } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ScanStep } from '@/flows/steps/scan-step';
import type { CardReader, ReaderHandlers } from '@/nfc/types';

/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 24, left: 0 } };

let mockHandlers: ReaderHandlers | null = null;
const mockClose = jest.fn();
const mockOpenSettings = jest.fn(async () => {});

// Como em um build do EAS: leitor sem `TestControls`.
jest.mock('@/nfc/create-reader', () => ({
  createReader: (): CardReader => ({
    open: (handlers) => {
      mockHandlers = handlers;
      handlers.onStatus('starting');
      return { close: mockClose };
    },
    watchAvailability: () => () => {},
    openSettings: mockOpenSettings,
  }),
}));

test('leitor real: NFC desligado, retomada, recusa e aceite, sem botões de teste', async () => {
  const vibrate = jest.spyOn(Vibration, 'vibrate');
  const onAccept = jest.fn();
  const view = await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ScanStep
        kicker="Débito"
        title="Debitar"
        validate={(uid) => (uid === '11:22' ? null : 'Cartão não cadastrado')}
        onAccept={onAccept}
        onCancel={jest.fn()}
      />
    </SafeAreaProvider>,
  );
  expect(screen.getByText('Ativando NFC…')).toBeTruthy();
  expect(screen.queryByText(/teste/i)).toBeNull();

  await act(async () => mockHandlers?.onStatus('disabled'));
  expect(screen.getByText('O NFC está desligado.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Ativar NFC' }));
  expect(mockOpenSettings).toHaveBeenCalledTimes(1);

  await act(async () => mockHandlers?.onStatus('ready'));
  expect(screen.getByText('Pronto! Aproxime o cartão do celular')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Ativar NFC' })).toBeNull();

  await act(async () => mockHandlers?.onUid('99:99'));
  expect(screen.getByText('Cartão não cadastrado')).toBeTruthy();
  expect(vibrate).toHaveBeenLastCalledWith([0, 60, 40, 60]);
  expect(mockClose).not.toHaveBeenCalled();

  await act(async () => mockHandlers?.onUid('11:22'));
  expect(onAccept).toHaveBeenCalledWith('11:22');
  expect(vibrate).toHaveBeenLastCalledWith(80);
  await view.unmount();
  expect(mockClose).toHaveBeenCalledTimes(1);
});
