/** Medidas e cores portadas do `styles.css` do protótipo (1rem = 16). */
export const colors = {
  background: '#070b1c',
  surface: '#121a33',
  surfaceRaised: '#1b2547',
  line: '#263257',
  text: '#f2f4fb',
  muted: '#8c95b4',
  primary: '#2f5bea',
  onPrimary: '#ffffff',
  highlight: '#ffd23f',
  onHighlight: '#1a1400',
  credit: '#2fc77a',
  debit: '#ef4150',
  danger: '#ef4150',
  transfer: '#7aa0ff',
  /** Etiqueta de cartão sem cor conhecida. */
  noCardColor: '#3a4466',
  backdrop: 'rgba(0, 0, 0, 0.65)',
} as const;

/** Cor de destaque de cada folha (`.tone-*`). */
export const tones = {
  neutral: colors.text,
  accent: colors.highlight,
  credit: colors.credit,
  debit: colors.debit,
  transfer: colors.transfer,
  danger: colors.danger,
} as const;
export type Tone = keyof typeof tones;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 30 } as const;

export const radius = {
  /** Campos de texto */
  sm: 12,
  /** Botões, teclas, linhas de resultado */
  md: 14,
  /** Cartões */
  card: 16,
  /** Superfícies, blocos das operações e faixa do atalho */
  lg: 18,
  /** Topo da folha inferior */
  sheet: 26,
  pill: 99,
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 21,
  title: 24,
  result: 32,
  hero: 42,
} as const;

/** Menor lado de qualquer área de toque. */
export const MIN_TOUCH = 44;
/** Em telas largas, o conteúdo fica centralizado (`max-width` do `body`). */
export const MAX_CONTENT_WIDTH = 520;
/** Proporção do cartão físico (`aspect-ratio` do `.bankcard`). */
export const CARD_ASPECT_RATIO = 1.586;

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Equivale a `color-mix(in srgb, base, other weight%)`; `weight` de 0 a 1. */
export function mixColors(base: string, other: string, weight: number): string {
  const target = channels(other);
  const mixed = channels(base).map((value, i) => Math.round(value * (1 - weight) + (target[i] ?? 0) * weight));
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

export function withAlpha(hex: string, alpha: number): string {
  return `rgba(${channels(hex).join(', ')}, ${alpha})`;
}

/** Início e fim do gradiente de 135° do cartão. */
export const cardGradient = (hex: string): [string, string] => [
  // 100% da cor + 8% de branco, normalizados pelo CSS para 108.
  mixColors(hex, '#ffffff', 8 / 108),
  mixColors(hex, '#000000', 0.3),
];
