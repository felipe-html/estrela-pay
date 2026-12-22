import type { ReactNode } from 'react';

import { Button, ButtonRow } from '@/components/button';
import { Sheet } from '@/components/sheet';

type ConfirmStepProps = {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Confirmação das ações que descartam algo. */
export function ConfirmStep({ title, message, confirmLabel, onConfirm, onCancel }: ConfirmStepProps) {
  return (
    <Sheet
      title={title}
      hint={message}
      onCancel={onCancel}
      footer={
        <ButtonRow>
          <Button label="Cancelar" onPress={onCancel} variant="ghost" />
          <Button label={confirmLabel} onPress={onConfirm} variant="danger" />
        </ButtonRow>
      }
    />
  );
}
