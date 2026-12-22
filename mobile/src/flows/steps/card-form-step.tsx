import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BankCard } from '@/components/bank-card';
import { Button, ButtonRow } from '@/components/button';
import { Sheet } from '@/components/sheet';
import { AppText } from '@/components/text';
import { TextField } from '@/components/text-field';
import { type Card, CARD_COLORS, type CardColor, type CardForm, colorOwner, defaultLabel, firstFreeColor, MAX_LABEL_LENGTH } from '@/domain';
import { useAppState } from '@/state';
import { colors, fontSize, mixColors, radius, spacing } from '@/theme';

type CardFormStepProps = {
  uid: string;
  /** Presente ao editar. */
  card?: Card;
  /** Mensagem de recusa ou null quando salvou. */
  onSubmit: (form: CardForm) => string | null;
  onCancel: () => void;
};

const COLOR_ROWS = [CARD_COLORS.slice(0, 3), CARD_COLORS.slice(3)];

/** Cor da etiqueta e apelido, com a prévia do cartão. */
export function CardFormStep({ uid, card, onSubmit, onCancel }: CardFormStepProps) {
  const cards = useAppState((s) => s.cards);
  // Sem cor livre não se chega aqui; se chegar, o domínio recusa a cor repetida ao salvar.
  const [color, setColor] = useState(() => card?.color ?? firstFreeColor(cards) ?? 'roxo');
  // null enquanto o apelido acompanha a cor.
  const [typedLabel, setTypedLabel] = useState<string | null>(card?.label ?? null);
  const [error, setError] = useState<string | null>(null);
  const label = typedLabel ?? defaultLabel(color);
  const submit = () => setError(onSubmit({ color, label }));

  return (
    <Sheet
      kicker="Cartões"
      title={card ? 'Editar cartão' : 'Novo cartão'}
      tone="accent"
      onCancel={onCancel}
      footer={
        <ButtonRow>
          <Button label="Cancelar" onPress={onCancel} variant="ghost" />
          <Button label="Salvar" onPress={submit} />
        </ButtonRow>
      }
    >
      <BankCard big color={color} label={label || '—'} uid={uid} />
      <AppText style={styles.label}>Cor da etiqueta</AppText>
      <View accessibilityRole="radiogroup" style={styles.colors}>
        {COLOR_ROWS.map((row, i) => (
          <View key={i} style={styles.colorRow}>
            {row.map((option) => (
              <ColorOption
                key={option.id}
                color={option}
                onPress={() => {
                  setColor(option.id);
                  setError(null);
                }}
                owner={colorOwner(cards, option.id, uid)}
                selected={option.id === color}
              />
            ))}
          </View>
        ))}
      </View>
      <AppText style={styles.label}>Apelido</AppText>
      <TextField
        accessibilityLabel="Apelido"
        error={error}
        maxLength={MAX_LABEL_LENGTH}
        onChangeText={(text) => {
          setTypedLabel(text);
          setError(null);
        }}
        onSubmitEditing={submit}
        value={label}
      />
    </Sheet>
  );
}

function ColorOption({ color, owner, selected, onPress }: { color: CardColor; owner: Card | null; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={owner ? `${color.name}, em uso por ${owner.label}` : color.name}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: !!owner }}
      disabled={!!owner}
      onPress={onPress}
      style={[styles.option, selected && styles.selected, owner && styles.taken]}
    >
      <View style={[styles.dot, { backgroundColor: color.hex }]} />
      <AppText style={styles.optionName}>{color.name}</AppText>
      {owner && (
        <AppText numberOfLines={1} variant="small" style={styles.owner}>
          {owner.label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.muted, fontSize: 13.5, fontWeight: '600', marginBottom: spacing.sm },
  colors: { gap: spacing.sm, marginBottom: 14 },
  colorRow: { flexDirection: 'row', gap: spacing.sm },
  option: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderColor: 'transparent',
    borderRadius: radius.md,
    borderWidth: 2,
    flex: 1,
    gap: 6,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  selected: { backgroundColor: mixColors(colors.surfaceRaised, colors.highlight, 0.1), borderColor: colors.highlight },
  taken: { opacity: 0.4 },
  dot: { borderColor: 'rgba(255, 255, 255, 0.15)', borderRadius: radius.pill, borderWidth: 2, height: 30, width: 30 },
  optionName: { fontSize: fontSize.sm - 1, fontWeight: '600', textAlign: 'center' },
  owner: { fontSize: 11, marginTop: -4 },
});
