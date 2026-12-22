import { type ReactNode, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useAnimatedValue, View } from 'react-native';

import { Button, ButtonRow } from '@/components/button';
import { Icon } from '@/components/icon';
import { Sheet } from '@/components/sheet';
import { AppText } from '@/components/text';
import { getCardReader, type ScanStatus, useCardScan } from '@/nfc';
import { useAppState } from '@/state';
import { colors, radius, type Tone, tones } from '@/theme';

type ScanStepProps = {
  kicker: string;
  title: string;
  hint?: ReactNode;
  tone?: Tone;
  /** Entre a instrução e a animação: quem já entrou na partida. */
  children?: ReactNode;
  /** Botão antes do Cancelar. */
  action?: { label: string; onPress: () => void };
  /** Cadastro: o leitor de teste também oferece um cartão desconhecido. */
  allowNew?: boolean;
  /** Intervalo antes de aceitar cartões, para não reler o da etapa anterior. */
  pauseMs?: number;
  validate: (uid: string) => string | null;
  onAccept: (uid: string) => void;
  onCancel: () => void;
};

/** Leitura de cartão, comum a todos os fluxos. O leitor fica ligado enquanto a etapa está montada. */
export function ScanStep({ kicker, title, hint, tone = 'accent', children, action, allowNew = false, pauseMs, validate, onAccept, onCancel }: ScanStepProps) {
  const status = useCardScan({ validate, onAccept, pauseMs });
  const cards = useAppState((s) => s.cards);
  const reader = getCardReader();
  // `__DEV__` literal: nem o nome dos botões de teste chega aos builds de release.
  const TestControls = __DEV__ ? reader.TestControls : undefined;
  return (
    <Sheet
      kicker={kicker}
      title={title}
      hint={hint}
      tone={tone}
      onCancel={onCancel}
      footer={
        <ButtonRow>
          {status.canOpenSettings && <Button label="Ativar NFC" onPress={() => void reader.openSettings()} />}
          {action && <Button {...action} />}
          <Button label="Cancelar" onPress={onCancel} variant="ghost" />
        </ButtonRow>
      }
    >
      {children}
      <Waves color={tones[tone]} spaced={!!children} />
      <StatusLine status={status} />
      {TestControls && <TestControls cards={cards} allowNew={allowNew} />}
    </Sheet>
  );
}

function StatusLine({ status }: { status: ScanStatus }) {
  const shake = useAnimatedValue(0);
  const reduceMotion = useReduceMotion();

  // Cada recusa é um objeto novo: a mesma mensagem duas vezes também treme.
  useEffect(() => {
    if (!status.isError || reduceMotion) return;
    const move = (toValue: number) => Animated.timing(shake, { toValue, duration: 75, useNativeDriver: true });
    const animation = Animated.sequence([move(-6), move(0), move(6), move(0)]);
    animation.start();
    return () => animation.stop();
  }, [status, shake, reduceMotion]);

  return (
    <Animated.View style={[styles.status, { transform: [{ translateX: shake }] }]}>
      <AppText accessibilityLiveRegion="assertive" style={[styles.statusText, status.isError && styles.error]}>
        {status.message}
      </AppText>
    </Animated.View>
  );
}

const PULSE_MS = 2200;

function Waves({ color, spaced }: { color: string; spaced: boolean }) {
  const reduceMotion = useReduceMotion();
  return (
    <View style={[styles.waves, spaced && styles.wavesSpaced]}>
      {[0, 1, 2].map((i) =>
        reduceMotion ? (
          <View key={i} style={[styles.ring, { borderColor: color, opacity: 0.5 - i * 0.15, transform: [{ scale: 1.2 + i * 0.3 }] }]} />
        ) : (
          <Ring key={i} color={color} delay={(i * PULSE_MS) / 3} />
        ),
      )}
      <View style={styles.waveIcon}>
        <Icon name="nfc" size={40} color={color} />
      </View>
    </View>
  );
}

function Ring({ color, delay }: { color: string; delay: number }) {
  const progress = useAnimatedValue(0);
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: PULSE_MS,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    );
    const timer = setTimeout(() => pulse.start(), delay);
    return () => {
      clearTimeout(timer);
      pulse.stop();
    };
  }, [progress, delay]);
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.8, 2] });
  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] });
  return <Animated.View style={[styles.ring, { borderColor: color, opacity, transform: [{ scale }] }]} />;
}

/** "Remover animações" do Android. */
function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduce(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return reduce;
}

const styles = StyleSheet.create({
  waves: { alignItems: 'center', height: 170, justifyContent: 'center', marginBottom: 6 },
  wavesSpaced: { marginTop: 6 },
  ring: { borderRadius: radius.pill, borderWidth: 2, height: 96, position: 'absolute', width: 96 },
  waveIcon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    height: 84,
    justifyContent: 'center',
    width: 84,
  },
  status: { marginBottom: 6 },
  statusText: { fontWeight: '600', textAlign: 'center' },
  error: { color: colors.danger },
});
