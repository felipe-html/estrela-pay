import { fireEvent, render, screen } from '@testing-library/react-native';

import { isRandomUid } from '@/domain';

import { createTestReader } from '../expo-go-test-reader';

test('botões entregam o UID do cartão cadastrado ou de um novo, só com a leitura aberta', async () => {
  const reader = createTestReader();
  const { TestControls } = reader;
  if (!TestControls) throw new Error('sem botões');
  await render(<TestControls cards={[{ uid: '11:22:33:44', label: 'Cartão Roxo' }]} allowNew />);

  const onUid = jest.fn();
  await fireEvent.press(screen.getByText('Cartão Roxo'));
  expect(onUid).not.toHaveBeenCalled();

  const session = reader.open({ onStatus: jest.fn(), onUid });
  await fireEvent.press(screen.getByText('Cartão Roxo'));
  expect(onUid).toHaveBeenLastCalledWith('11:22:33:44');
  await fireEvent.press(screen.getByText('Cartão novo'));
  const uid = onUid.mock.lastCall[0];
  expect(uid).toMatch(/^([0-9A-F]{2}:){3}[0-9A-F]{2}$/);
  expect(isRandomUid(uid)).toBe(false);

  session.close();
  await fireEvent.press(screen.getByText('Cartão Roxo'));
  expect(onUid).toHaveBeenCalledTimes(2);
});
