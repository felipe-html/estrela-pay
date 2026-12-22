import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import logo from '@/assets/images/logo.png';
import { colorById, type ColorId, lastDigits } from '@/domain';
import { CARD_ASPECT_RATIO, cardGradient, colors, radius, spacing } from '@/theme';

import { AppText } from './text';

type BankCardProps = {
  uid: string;
  label: string;
  color: ColorId | null;
  /** Na partida: o nome vira o destaque e o saldo aparece (já formatado). */
  player?: { name: string; balance: string };
  big?: boolean;
};

/** Texto maior estouraria a proporção de cartão; quem amplia mais recebe o cartão largo do Início. */
const MAX_SCALE = 1.2;

/** Cartão no estilo cartão de banco, na cor da etiqueta. */
export function BankCard({ uid, label, color, player, big = false }: BankCardProps) {
  const cardColor = colorById(color);
  const base = cardColor?.hex ?? colors.noCardColor;
  const text = { color: cardColor?.on ?? colors.onPrimary };
  const caption = player ? label : (cardColor?.name ?? 'Sem cor');
  const title = player?.name ?? label;
  const size = big ? bigStyles : smallStyles;

  return (
    <View
      accessible
      accessibilityLabel={[title, caption, player && `saldo ${player.balance}`].filter(Boolean).join(', ')}
      style={[styles.card, size.card]}
    >
      <CardBackground base={base} />
      <View style={styles.top}>
        <Image source={logo} style={size.logo} resizeMode="contain" />
        <AppText maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={[styles.shrink, styles.soft, size.caption, text]}>
          {caption}
        </AppText>
      </View>
      <AppText maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={[styles.name, size.name, text]}>
        {title}
      </AppText>
      <View style={styles.bottom}>
        {player && (
          <View style={styles.balance}>
            <AppText maxFontSizeMultiplier={MAX_SCALE} style={[styles.soft, size.small, text]}>
              Saldo
            </AppText>
            <AppText
              adjustsFontSizeToFit
              maxFontSizeMultiplier={MAX_SCALE}
              numberOfLines={1}
              style={[styles.balanceValue, size.balance, text]}
            >
              {player.balance}
            </AppText>
          </View>
        )}
        {/* Sem espaço para tudo, os pontos somem primeiro; os últimos dígitos ficam. */}
        <View style={styles.uid}>
          <AppText
            ellipsizeMode="clip"
            maxFontSizeMultiplier={MAX_SCALE}
            numberOfLines={1}
            style={[styles.mono, styles.dots, styles.soft, size.uid, text]}
          >
            ••••
          </AppText>
          <AppText maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={[styles.mono, styles.soft, size.uid, text]}>
            {lastDigits(uid)}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const VIEW_WIDTH = 100 * CARD_ASPECT_RATIO;

/** Os dois `linear-gradient` do `.bankcard`, com as pontas calculadas para a proporção do cartão. */
function CardBackground({ base }: { base: string }) {
  const [from, to] = cardGradient(base);
  const id = `card${base.slice(1)}`;
  return (
    <Svg preserveAspectRatio="none" style={StyleSheet.absoluteFill} viewBox={`0 0 ${VIEW_WIDTH} 100`}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={14.65} y1={-14.65} x2={143.95} y2={114.65}>
          <Stop offset={0} stopColor={from} />
          <Stop offset={1} stopColor={to} />
        </LinearGradient>
        <LinearGradient id={`${id}gloss`} gradientUnits="userSpaceOnUse" x1={-3.25} y1={6.11} x2={161.85} y2={93.89}>
          <Stop offset={0.52} stopColor="#ffffff" stopOpacity={0} />
          <Stop offset={0.522} stopColor="#ffffff" stopOpacity={0.16} />
          <Stop offset={0.75} stopColor="#ffffff" stopOpacity={0.06} />
          <Stop offset={0.752} stopColor="#ffffff" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect fill={`url(#${id})`} height={100} width={VIEW_WIDTH} />
      <Rect fill={`url(#${id}gloss)`} height={100} width={VIEW_WIDTH} />
    </Svg>
  );
}

/** Miniatura da etiqueta. Decorativa: o apelido ou o nome vem sempre ao lado. */
export function CardSwatch({ color, small = false }: { color: ColorId | null; small?: boolean }) {
  const base = colorById(color)?.hex ?? colors.noCardColor;
  const id = `swatch${base.slice(1)}`;
  const [width, height, corner] = small ? [30, 20, 4] : [46, 30, 6];
  return (
    <Svg height={height} width={width}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset={0} stopColor={base} />
          <Stop offset={1} stopColor={cardGradient(base)[1]} />
        </LinearGradient>
      </Defs>
      <Rect fill={`url(#${id})`} height={height} rx={corner} width={width} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: {
    aspectRatio: CARD_ASPECT_RATIO,
    borderRadius: radius.card,
    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  top: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  bottom: { alignItems: 'flex-end', flexDirection: 'row', gap: 4, justifyContent: 'space-between' },
  shrink: { flexShrink: 1 },
  soft: { opacity: 0.85 },
  name: { fontWeight: '700' },
  balance: { flexShrink: 1 },
  balanceValue: { fontVariant: ['tabular-nums'], fontWeight: '700' },
  uid: { flexDirection: 'row', flexShrink: 1000, gap: 5, justifyContent: 'flex-end', marginLeft: 'auto' },
  dots: { flexShrink: 1, overflow: 'hidden' },
  mono: { flexShrink: 0, fontFamily: 'monospace' },
});

const smallStyles = StyleSheet.create({
  card: { paddingHorizontal: 14, paddingVertical: 10 },
  logo: { height: 20, width: 20 },
  caption: { fontSize: 11.5 },
  name: { fontSize: 16 },
  small: { fontSize: 10.5 },
  balance: { fontSize: 15.5 },
  uid: { fontSize: 10 },
});

const bigStyles = StyleSheet.create({
  card: { alignSelf: 'center', marginBottom: 18, maxWidth: 340, paddingHorizontal: spacing.xl, paddingVertical: 18, width: '100%' },
  logo: { height: 28, width: 28 },
  caption: { fontSize: 14.5 },
  name: { fontSize: 22.5 },
  small: { fontSize: 10.5 },
  balance: { fontSize: 19 },
  uid: { fontSize: 13 },
});
