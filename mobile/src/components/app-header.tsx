import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import logo from '@/assets/images/logo.png';
import { type ReaderAvailability, useReaderAvailability } from '@/nfc';
import { actions, useAppState } from '@/state';
import { colors, fontSize, MAX_CONTENT_WIDTH, spacing } from '@/theme';

import { IconButton } from './button';
import { AppText } from './text';

const READER_LABELS: Record<ReaderAvailability, string> = {
  available: 'Leitura NFC',
  disabled: 'NFC desligado',
  unavailable: 'NFC indisponível',
};

/** Tamanho máximo do texto nas barras fixas: maior que isso, elas tomariam a tela. */
export const BAR_MAX_SCALE = 1.3;

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const availability = useReaderAvailability();
  const showBalances = useAppState((s) => s.settings.showBalances);
  return (
    <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
      <View accessible style={styles.brand}>
        <Image source={logo} style={styles.logo} resizeMode="contain" />
        <View style={styles.names}>
          <AppText maxFontSizeMultiplier={BAR_MAX_SCALE} style={styles.name}>
            Estrela<AppText style={[styles.name, styles.highlight]}>Pay</AppText>
          </AppText>
          <AppText maxFontSizeMultiplier={BAR_MAX_SCALE} variant="small">
            {availability ? READER_LABELS[availability] : ' '}
          </AppText>
        </View>
      </View>
      <IconButton
        icon={showBalances ? 'eye' : 'eyeOff'}
        label={showBalances ? 'Ocultar saldos' : 'Mostrar saldos'}
        large
        onPress={() => actions.setShowBalances(!showBalances)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: colors.background,
    flexDirection: 'row',
    justifyContent: 'space-between',
    maxWidth: MAX_CONTENT_WIDTH,
    paddingBottom: 10,
    paddingHorizontal: spacing.xl,
    width: '100%',
  },
  brand: { alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: spacing.md },
  logo: { height: 46, width: 46 },
  names: { flexShrink: 1 },
  name: { fontSize: fontSize.xl + 1, fontWeight: '800', letterSpacing: -0.2 },
  highlight: { color: colors.highlight },
});
