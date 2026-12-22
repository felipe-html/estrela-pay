import { useState } from 'react';

import { Button, ButtonRow } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { AppText, Bold } from '@/components/text';
import { TextField } from '@/components/text-field';
import { MAX_PLAYER_NAME_LENGTH } from '@/domain';

type NameStepProps = {
  title: string;
  cardLabel: string;
  initialName?: string;
  submitLabel: string;
  /** Mensagem de recusa ou null quando o nome foi aceito. */
  onSubmit: (name: string) => string | null;
  onCancel: () => void;
};

export function NameStep({ title, cardLabel, initialName = '', submitLabel, onSubmit, onCancel }: NameStepProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const submit = () => setError(onSubmit(name));
  return (
    <Sheet
      title={title}
      hint={
        <AppText variant="muted">
          Cartão <Bold>{cardLabel}</Bold>
        </AppText>
      }
      onCancel={onCancel}
      footer={
        <ButtonRow>
          <Button label="Cancelar" onPress={onCancel} variant="ghost" />
          <Button label={submitLabel} onPress={submit} />
        </ButtonRow>
      }
    >
      <TextField
        accessibilityLabel={title}
        autoCapitalize="words"
        autoFocus
        error={error}
        maxLength={MAX_PLAYER_NAME_LENGTH}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        onSubmitEditing={submit}
        placeholder="Ex.: Ana"
        value={name}
      />
    </Sheet>
  );
}
