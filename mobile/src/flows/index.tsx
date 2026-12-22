import { createContext, type ReactNode, use, useEffect, useState } from 'react';
import { Animated, Keyboard, StyleSheet, useAnimatedValue, View } from 'react-native';

import { showToast } from '@/components/toast';
import { validateDeleteCard } from '@/domain';
import { store } from '@/state';
import { colors } from '@/theme';

import { AddCardFlow, DeleteCardFlow, EditCardFlow, WipeFlow } from './cards';
import { FinishFlow, NewGameFlow, sendToCardsIfTooFew } from './game';
import { CreditFlow, DebitFlow, ResetFlow, TransferFlow } from './operations';
import { PlayersFlow } from './players';

/** Fluxos que exigem uma partida em andamento. */
export type GameFlow = { name: 'credit' | 'shortcut' | 'debit' | 'transfer' | 'reset' | 'players' | 'finish' };

export type Flow =
  | GameFlow
  | { name: 'newGame' | 'addCard' | 'wipe' }
  | { name: 'editCard' | 'deleteCard'; uid: string };

const FlowContext = createContext<{ open: (flow: Flow) => void; isOpen: boolean }>({ open: () => {}, isOpen: false });

export const useFlow = () => use(FlowContext);

/** Recusas conhecidas antes de abrir a folha. */
function canOpen(flow: Flow): boolean {
  const state = store.getState();
  if (flow.name === 'newGame' && !state.game) return !sendToCardsIfTooFew();
  if (flow.name === 'deleteCard') {
    const refusal = validateDeleteCard(state, flow.uid);
    if (refusal) showToast(refusal);
    return !refusal;
  }
  return true;
}

/** Um fluxo por vez, na folha inferior, por cima de todas as telas. */
export function FlowProvider({ children }: { children: ReactNode }) {
  const [flow, setFlow] = useState<Flow | null>(null);
  const open = (next: Flow) => {
    Keyboard.dismiss();
    if (canOpen(next)) setFlow(next);
  };
  return (
    <FlowContext value={{ open, isOpen: flow !== null }}>
      {/* Com a folha aberta, o leitor de tela não alcança o que está atrás. */}
      <View importantForAccessibility={flow ? 'no-hide-descendants' : 'auto'} style={styles.fill}>
        {children}
      </View>
      {flow && (
        <View style={StyleSheet.absoluteFill}>
          <Backdrop />
          <FlowView flow={flow} onClose={() => setFlow(null)} />
        </View>
      )}
    </FlowContext>
  );
}

function FlowView({ flow, onClose }: { flow: Flow; onClose: () => void }) {
  switch (flow.name) {
    case 'credit':
      return <CreditFlow onClose={onClose} />;
    case 'shortcut':
      return <CreditFlow shortcut onClose={onClose} />;
    case 'debit':
      return <DebitFlow onClose={onClose} />;
    case 'transfer':
      return <TransferFlow onClose={onClose} />;
    case 'reset':
      return <ResetFlow onClose={onClose} />;
    case 'players':
      return <PlayersFlow onClose={onClose} />;
    case 'finish':
      return <FinishFlow onClose={onClose} />;
    case 'newGame':
      return <NewGameFlow onClose={onClose} />;
    case 'addCard':
      return <AddCardFlow onClose={onClose} />;
    case 'editCard':
      return <EditCardFlow uid={flow.uid} onClose={onClose} />;
    case 'deleteCard':
      return <DeleteCardFlow uid={flow.uid} onClose={onClose} />;
    case 'wipe':
      return <WipeFlow onClose={onClose} />;
  }
}

function Backdrop() {
  const opacity = useAnimatedValue(0);
  useEffect(() => {
    const animation = Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [opacity]);
  return <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity }]} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: colors.backdrop },
});
