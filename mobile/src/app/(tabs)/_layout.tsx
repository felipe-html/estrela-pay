import { Tabs } from 'expo-router';
import { KeyboardAvoidingView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader, BAR_MAX_SCALE } from '@/components/app-header';
import { Icon, type IconName } from '@/components/icon';
import { AppText } from '@/components/text';
import { useFlow } from '@/flows';
import { colors, radius } from '@/theme';

const LABEL_SIZE = 12.5;

const tabOptions = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => (
    <View style={[styles.icon, focused && styles.iconFocused]}>
      <Icon name={icon} size={focused ? 20 : 26} color={focused ? colors.background : colors.muted} />
    </View>
  ),
  tabBarLabel: ({ focused }: { focused: boolean }) => (
    <AppText maxFontSizeMultiplier={BAR_MAX_SCALE} numberOfLines={1} style={[styles.label, focused && styles.labelFocused]}>
      {title}
    </AppText>
  ),
});

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { isOpen } = useFlow();
  const labelGrowth = LABEL_SIZE * (Math.min(useWindowDimensions().fontScale, BAR_MAX_SCALE) - 1) * 1.3;
  return (
    // Com uma folha aberta, é ela que sobe com o teclado; o fundo fica parado.
    <KeyboardAvoidingView behavior="padding" enabled={!isOpen} style={styles.fill}>
      <AppHeader />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarItemStyle: styles.item,
          tabBarLabelPosition: 'below-icon',
          tabBarStyle: [styles.bar, { height: 68 + Math.max(0, labelGrowth) + insets.bottom }],
        }}
      >
        <Tabs.Screen name="index" options={tabOptions('Início', 'home')} />
        <Tabs.Screen name="cartoes" options={tabOptions('Cartões', 'card')} />
        <Tabs.Screen name="ajustes" options={tabOptions('Ajustes', 'sliders')} />
      </Tabs>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { backgroundColor: colors.background, flex: 1 },
  bar: { borderTopWidth: 1, elevation: 0 },
  item: { justifyContent: 'center', paddingTop: 4 },
  icon: { alignItems: 'center', borderRadius: radius.pill, height: 26, justifyContent: 'center', width: 26 },
  iconFocused: { backgroundColor: colors.text },
  label: { color: colors.muted, fontSize: LABEL_SIZE, marginTop: 4 },
  labelFocused: { color: colors.text, fontWeight: '600' },
});
