import { StyleSheet, View } from 'react-native';

import { formatMoney, type LogEntry } from '@/domain';
import { colors, radius } from '@/theme';

import { formatTime } from './format-date';
import { Icon, type IconName } from './icon';
import { AppText } from './text';

type Line = { icon: IconName; iconColor: string; text: string; value: string; valueColor: string };

function describe(entry: LogEntry): Line {
  if (entry.type === 'rename') {
    return { icon: 'pencil', iconColor: colors.muted, text: `${entry.from} agora é ${entry.to}`, value: '', valueColor: colors.text };
  }
  const value = formatMoney(entry.amount);
  const plain = { value, valueColor: colors.text };
  switch (entry.type) {
    case 'credit':
      return { icon: 'credit', iconColor: colors.credit, text: `Crédito para ${entry.to}`, value: `+${value}`, valueColor: colors.credit };
    case 'shortcut':
      return { icon: 'bolt', iconColor: colors.highlight, text: `Atalho para ${entry.to}`, value: `+${value}`, valueColor: colors.credit };
    case 'debit':
      return { icon: 'debit', iconColor: colors.debit, text: `Débito de ${entry.from}`, value: `−${value}`, valueColor: colors.debit };
    case 'transfer':
      return { ...plain, icon: 'transfer', iconColor: colors.transfer, text: `${entry.from} → ${entry.to}` };
    case 'join':
      return { ...plain, icon: 'plus', iconColor: colors.muted, text: `${entry.to} entrou na partida` };
    case 'leave':
      return { ...plain, icon: 'trash', iconColor: colors.muted, text: `${entry.from} saiu da partida` };
    case 'reset':
      return { ...plain, icon: 'reset', iconColor: colors.muted, text: 'Jogo reiniciado', value: `${value} cada` };
    case 'start':
      return { ...plain, icon: 'flag', iconColor: colors.muted, text: `Partida iniciada · ${entry.count} jogadores`, value: `${value} cada` };
  }
}

export function Statement({ entries }: { entries: readonly LogEntry[] }) {
  return (
    <View>
      {entries.map((entry, i) => {
        const line = describe(entry);
        return (
          // Entradas novas entram no topo: contar do fim mantém a chave de cada linha.
          <View key={entries.length - i} accessible style={[styles.row, i < entries.length - 1 && styles.divider]}>
            <View style={styles.icon}>
              <Icon name={line.icon} size={20} color={line.iconColor} />
            </View>
            <View style={styles.main}>
              <AppText style={styles.text}>{line.text}</AppText>
              <AppText variant="small" style={styles.time}>
                {formatTime(entry.at)}
              </AppText>
            </View>
            <AppText style={[styles.value, { color: line.valueColor }]}>{line.value}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', flexDirection: 'row', gap: 14, paddingVertical: 12 },
  divider: { borderBottomColor: colors.line, borderBottomWidth: 1 },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  main: { flex: 1 },
  text: { fontSize: 15 },
  time: { marginTop: 2 },
  value: { flexShrink: 0, fontSize: 15, fontVariant: ['tabular-nums'], fontWeight: '600', maxWidth: '50%', textAlign: 'right' },
});
