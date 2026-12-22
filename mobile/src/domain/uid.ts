/** Maiúsculas, só hexadecimais, bytes separados por `:`. Sem hexadecimais, devolve ''. */
export function normalizeUid(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const hex = raw.toUpperCase().replace(/[^0-9A-F]/g, '');
  return (hex.match(/.{1,2}/g) ?? []).join(':');
}

/** UID de 4 bytes iniciado por 08 é aleatório: muda a cada aproximação. */
export const isRandomUid = (uid: string): boolean => /^08(:[0-9A-F]{2}){3}$/.test(uid);

export const lastDigits = (uid: string): string => uid.replace(/:/g, '').slice(-4);
