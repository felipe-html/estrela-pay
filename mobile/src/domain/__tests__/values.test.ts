import {
  addChip, centsToDigits, digitsToCents, formatBalance, formatDecimal, formatMoney, isRandomUid, lastDigits,
  normalizeUid, parseSettingInput, pressKey, reais,
} from '..';

const plain = (text: string) => text.replace(/\u00a0/g, ' ');

describe('dinheiro', () => {
  test.each([
    [0, 'R$ 0'],
    [50, 'R$ 0,50'],
    [100_000, 'R$ 1.000'],
    [1_500_000, 'R$ 15.000'],
    [1_700_050, 'R$ 17.000,50'],
    [123_456_789_05, 'R$ 123.456.789,05'],
  ])('%i centavos aparece como %s', (cents, text) => {
    expect(plain(formatMoney(cents))).toBe(text);
  });

  test('ajustes sempre com duas casas', () => {
    expect(formatDecimal(1_500_000)).toBe('15.000,00');
    expect(formatDecimal(5)).toBe('0,05');
  });

  test('ajustes: dígitos entram pelos centavos, até 11', () => {
    expect(formatDecimal(parseSettingInput('2500000'))).toBe('25.000,00');
    expect(parseSettingInput('25.000,007')).toBe(25_000_007);
    expect(parseSettingInput('')).toBe(0);
    expect(parseSettingInput('123456789012')).toBe(12_345_678_901);
  });

  test('saldos ocultos', () => {
    expect(plain(formatBalance(100, false))).toBe('R$ ••••••');
    expect(plain(formatBalance(100, true))).toBe('R$ 1');
  });

  test('reais vira centavos sem erro de ponto flutuante', () => {
    expect(reais(2000.5)).toBe(200_050);
    expect(reais(1.1)).toBe(110);
  });
});

describe('teclado das operações', () => {
  test('digita, apaga e ignora zeros à esquerda', () => {
    expect(pressKey('', '0')).toBe('');
    expect(pressKey('', '000')).toBe('');
    expect(pressKey('1', '000')).toBe('1000');
    expect(pressKey('1000', 'backspace')).toBe('100');
  });

  test('limita a 9 dígitos', () => {
    expect(pressKey('123456789', '1')).toBe('123456789');
    expect(pressKey('1234567', '000')).toBe('1234567');
    expect(addChip('999999999', 100)).toBe('999999999');
  });

  test('atalhos somam e o valor sai em centavos', () => {
    expect(addChip('', 500)).toBe('500');
    expect(addChip('500', 1000)).toBe('1500');
    expect(digitsToCents('1500')).toBe(150_000);
    expect(digitsToCents('')).toBe(0);
  });

  test('preenche sem os centavos', () => {
    expect(centsToDigits(2_500_050)).toBe('25000');
    expect(centsToDigits(50)).toBe('');
  });
});

describe('UID', () => {
  test('normaliza', () => {
    expect(normalizeUid('a34f129c')).toBe('A3:4F:12:9C');
    expect(normalizeUid('a3-4f 12:9c')).toBe('A3:4F:12:9C');
    expect(normalizeUid('')).toBe('');
    expect(normalizeUid(undefined)).toBe('');
  });

  test('aleatório: só 4 bytes iniciados por 08', () => {
    expect(isRandomUid('08:12:34:56')).toBe(true);
    expect(isRandomUid('08:12:34:56:78:9A:BC')).toBe(false);
    expect(isRandomUid('A3:08:12:34')).toBe(false);
  });

  test('últimos dígitos', () => expect(lastDigits('A3:4F:12:9C')).toBe('129C'));
});
