import { type ComponentRef, type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  useAnimatedValue,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, MAX_CONTENT_WIDTH, radius, spacing, type Tone, tones } from '@/theme';

import { AppText } from './text';

type SheetProps = {
  children?: ReactNode;
  title?: string;
  /** Rótulo pequeno acima do título, na cor do tom. */
  kicker?: string;
  tone?: Tone;
  hint?: ReactNode;
  /** Botões: ficam sempre à vista, mesmo quando o conteúdo rola. */
  footer: ReactNode;
  /** Botão Cancelar, voltar do Android e toque fora. */
  onCancel: () => void;
};

/** Uma etapa na folha inferior. O fundo escuro é do `FlowProvider` e não pisca entre etapas. */
export function Sheet({ children, title, kicker, tone = 'neutral', hint, footer, onCancel }: SheetProps) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(() => Keyboard.isVisible());
  const entrance = useAnimatedValue(0);
  const cancel = useEffectEvent(onCancel);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel();
      return true;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    const animation = Animated.timing(entrance, { toValue: 1, duration: 200, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [entrance]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const translateY = entrance.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });

  return (
    <View accessibilityViewIsModal style={StyleSheet.absoluteFill}>
      {/* Invisível ao leitor de tela: Cancelar já está nos botões da folha. */}
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        onPress={onCancel}
        style={StyleSheet.absoluteFill}
        testID="sheet-backdrop"
      />
      <KeyboardAvoidingView
        behavior="padding"
        pointerEvents="box-none"
        style={[styles.container, { paddingTop: insets.top + spacing.xl }]}
      >
        <Animated.View
          style={[
            styles.panel,
            // Com o teclado aberto, a barra de gestos já está embaixo dele.
            { paddingBottom: spacing.xl + (keyboardVisible ? 0 : insets.bottom), transform: [{ translateY }] },
          ]}
        >
          <View style={styles.grip} />
          <ScrollView
            ref={scroll}
            bounces={false}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            // Campos de texto são sempre o último item: ao encolher para o teclado, continuam à vista.
            onLayout={() => {
              if (Keyboard.isVisible()) scroll.current?.scrollToEnd({ animated: false });
            }}
            style={styles.scroll}
          >
            {kicker && <AppText style={[styles.kicker, { color: tones[tone] }]}>{kicker}</AppText>}
            {title && (
              <AppText variant="heading" style={styles.title}>
                {title}
              </AppText>
            )}
            {hint && (
              <AppText variant="muted" style={styles.hint}>
                {hint}
              </AppText>
            )}
            {children}
          </ScrollView>
          <View style={styles.footer}>{footer}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    flexShrink: 1,
    maxWidth: MAX_CONTENT_WIDTH,
    paddingTop: 10,
    width: '100%',
  },
  grip: { alignSelf: 'center', backgroundColor: colors.line, borderRadius: 4, height: 4, marginBottom: 14, width: 40 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { paddingHorizontal: spacing.xl },
  kicker: { fontSize: 12.5, fontWeight: '700', letterSpacing: 1, marginBottom: 6, textTransform: 'uppercase' },
  title: { marginBottom: 7 },
  hint: { marginBottom: spacing.lg },
  footer: { paddingHorizontal: spacing.xl, paddingTop: 18 },
});
