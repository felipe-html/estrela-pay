import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

import { stateWithCards } from '@/domain/__tests__/helpers';
import { STORAGE_KEY } from '@/state/store';

/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: () => true }));
jest.mock('react-native-nfc-manager', () => {
  throw new Error('biblioteca nativa carregada no Expo Go');
});

test('no Expo Go, abre com os dados salvos e navega pelas três abas', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stateWithCards(3)));
  await renderRouter('./src/app');
  await waitFor(() => expect(screen.getByText('Nenhuma partida')).toBeTruthy());
  expect(screen.getByText(/^3 cartão\(ões\)/)).toBeTruthy();

  await act(async () => fireEvent.press(screen.getByRole('tab', { name: /Cartões/ })));
  expect(await screen.findByText('3 de 6')).toBeTruthy();

  await act(async () => fireEvent.press(screen.getByRole('tab', { name: /Ajustes/ })));
  expect(await screen.findByText('Leitor NFC')).toBeTruthy();
  expect(screen.getByText('Disponível')).toBeTruthy();
});
