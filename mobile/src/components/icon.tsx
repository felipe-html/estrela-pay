import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme';

/** Traços do objeto `ICONS` do protótipo (`app.js`), em uma grade de 24×24. */
const ICONS = {
  eye: (
    <>
      <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <Circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <Path d="M3 3l18 18" />
      <Path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6" />
      <Path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  credit: (
    <>
      <Path d="M17 7L7 17" />
      <Path d="M15 17H7V9" />
    </>
  ),
  debit: (
    <>
      <Path d="M7 17L17 7" />
      <Path d="M9 7h8v8" />
    </>
  ),
  transfer: (
    <>
      <Path d="M4 8h15l-4-4" />
      <Path d="M20 16H5l4 4" />
    </>
  ),
  reset: (
    <>
      <Path d="M3 12a9 9 0 1 0 3-6.7" />
      <Path d="M3 4v5h5" />
    </>
  ),
  flag: (
    <>
      <Path d="M5 21V4" />
      <Path d="M5 4h12l-2.5 4L17 12H5" />
    </>
  ),
  bolt: <Path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  home: (
    <>
      <Path d="M3 11l9-7 9 7" />
      <Path d="M5 10v10h14V10" />
    </>
  ),
  card: (
    <>
      <Rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <Path d="M2.5 10h19" />
      <Path d="M6 15h4" />
    </>
  ),
  sliders: (
    <>
      <Path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" />
      <Circle cx="15" cy="6" r="2" />
      <Circle cx="9" cy="12" r="2" />
      <Circle cx="17" cy="18" r="2" />
    </>
  ),
  nfc: (
    <>
      <Path d="M9 8.5a5 5 0 0 1 0 7" />
      <Path d="M12.5 5.5a9 9 0 0 1 0 13" />
      <Path d="M16 3a12.5 12.5 0 0 1 0 18" />
      <Circle cx="5.5" cy="12" r="1.3" />
    </>
  ),
  pencil: (
    <>
      <Path d="M4 20h4L19 9l-4-4L4 16z" />
      <Path d="M13.5 6.5l4 4" />
    </>
  ),
  trash: (
    <>
      <Path d="M4 7h16" />
      <Path d="M9 7V4h6v3" />
      <Path d="M6 7l1 13h10l1-13" />
    </>
  ),
  check: <Path d="M5 12l5 5 9-10" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  /** Tecla apagar: o protótipo usa o caractere ⌫, que falta em algumas fontes do Android. */
  backspace: (
    <>
      <Path d="M8 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8l-5-7z" />
      <Path d="M11 9.5l5 5M16 9.5l-5 5" />
    </>
  ),
  chevron: (
    <>
      <Path d="M5 12h14" />
      <Path d="M13 6l6 6-6 6" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICONS;

/** Decorativo: o rótulo de acessibilidade fica no botão que o contém. */
export function Icon({ name, size = 24, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </Svg>
  );
}
