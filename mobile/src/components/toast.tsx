import { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, useAnimatedValue, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, radius } from '@/theme';

import { AppText } from './text';

const VISIBLE_MS = 2200;

type Toast = { id: number; message: string };
let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: Toast | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Aviso rápido. Um novo substitui o anterior. */
export function showToast(message: string): void {
  clearTimeout(timer);
  timer = setTimeout(() => set(null), VISIBLE_MS);
  set({ id: (current?.id ?? 0) + 1, message });
  AccessibilityInfo.announceForAccessibility(message);
}

/** Fica acima das folhas; montado uma vez, no layout raiz. */
export function ToastHost() {
  const toast = useSyncExternalStore(subscribe, () => current);
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="none" style={[styles.host, { bottom: 92 + insets.bottom }]}>
      <ToastBubble key={toast.id} message={toast.message} />
    </View>
  );
}

function ToastBubble({ message }: { message: string }) {
  const progress = useAnimatedValue(0);
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: 1, duration: 200, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [progress]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });
  return (
    <Animated.View style={[styles.bubble, { opacity: progress, transform: [{ translateY }] }]}>
      <AppText style={styles.text}>{message}</AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: 'center', left: 0, paddingHorizontal: 20, position: 'absolute', right: 0 },
  bubble: { backgroundColor: colors.text, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 11 },
  text: { color: colors.background, fontSize: fontSize.sm, fontWeight: '600', textAlign: 'center' },
});
