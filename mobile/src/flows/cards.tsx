import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { AppText } from '@/components/text';
import { showToast } from '@/components/toast';
import { colorById, findCard, validateNewCard } from '@/domain';
import { actions, store, useAppState } from '@/state';
import { colors } from '@/theme';

import { CardFormStep } from './steps/card-form-step';
import { ConfirmStep } from './steps/confirm-step';
import { ScanStep } from './steps/scan-step';

type FlowProps = { onClose: () => void };

export function AddCardFlow({ onClose }: FlowProps) {
  const [uid, setUid] = useState<string | null>(null);
  if (uid === null) {
    return (
      <ScanStep
        allowNew
        kicker="Cartões"
        title="Cadastrar cartão"
        hint="Aproxime o cartão que deseja cadastrar."
        validate={(read) => validateNewCard(store.getState(), read)}
        onAccept={setUid}
        onCancel={onClose}
      />
    );
  }
  return (
    <CardFormStep
      uid={uid}
      onSubmit={(form) => {
        const result = actions.addCard(uid, form);
        if (!result.ok) return result.error;
        showToast('Cartão cadastrado');
        onClose();
        return null;
      }}
      onCancel={onClose}
    />
  );
}

export function EditCardFlow({ uid, onClose }: FlowProps & { uid: string }) {
  const card = useAppState((s) => findCard(s, uid));
  if (!card) return null;
  return (
    <CardFormStep
      uid={uid}
      card={card}
      onSubmit={(form) => {
        const result = actions.editCard(uid, form);
        if (!result.ok) return result.error;
        onClose();
        return null;
      }}
      onCancel={onClose}
    />
  );
}

export function DeleteCardFlow({ uid, onClose }: FlowProps & { uid: string }) {
  const card = useAppState((s) => findCard(s, uid));
  if (!card) return null;
  return (
    <ConfirmStep
      title={`Excluir "${card.label}"?`}
      message={
        <>
          O cartão <AppText style={styles.uid}>{uid}</AppText> será removido e a cor{' '}
          {colorById(card.color)?.name.toLowerCase()} fica livre.
        </>
      }
      confirmLabel="Excluir"
      onConfirm={() => {
        const result = actions.deleteCard(uid);
        if (!result.ok) showToast(result.error);
        onClose();
      }}
      onCancel={onClose}
    />
  );
}

export function WipeFlow({ onClose }: FlowProps) {
  return (
    <ConfirmStep
      title="Apagar todos os dados?"
      message="Cartões, partida e ajustes serão removidos deste aparelho."
      confirmLabel="Apagar tudo"
      onConfirm={() => {
        actions.wipe();
        showToast('Dados apagados');
        onClose();
      }}
      onCancel={onClose}
    />
  );
}

const styles = StyleSheet.create({ uid: { color: colors.muted, fontFamily: 'monospace', fontSize: 13 } });
