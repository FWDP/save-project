import { displayDate } from '@/lib/finance';
import { Text, TextInput } from '@/components/accessible-text';
import { useFinanceColors, useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ApiTransaction } from '@/lib/api';
import { expenseHistory } from '@/lib/account-dashboard';

export function ExpenseHistory({ transactions, currency, onOpen }: {
  transactions: ApiTransaction[];
  currency: string;
  onOpen: (id: string) => void;
}) {
  const colors = useFinanceColors();
  const styles = useThemedStyles(makeStyles);
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(20);
  const history = useMemo(() => expenseHistory(transactions, currency, search), [transactions, currency, search]);
  const money = (amount: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency }).format(amount);
  return <View style={styles.card}>
    <Text style={styles.title}>Expenses · All dates</Text>
    <Text style={styles.total}>{money(history.total)}</Text>
    <Text style={styles.meta}>{history.count} expense records · stored on this device</Text>
    {history.rejected ? <Text style={styles.meta}>{history.rejected} rejected records excluded from the amount total</Text> : null}
    <TextInput accessibilityLabel="Search dashboard expenses" value={search}
      onChangeText={value => { setSearch(value); setLimit(20); }} style={styles.search}
      placeholder="Search description, merchant, category or tags" placeholderTextColor={colors.textSecondary} />
    {history.rows.slice(0, limit).map(item => <Pressable key={item.id} accessibilityRole="button"
      onPress={() => onOpen(item.id)} style={styles.row}>
      <View style={styles.details}>
        <Text style={styles.text}>{item.description}</Text>
        <Text style={styles.meta}>{displayDate(item.date)} · {item.category}{item.merchant ? ` · ${item.merchant}` : ''}</Text>
        {item.tags?.length ? <Text style={styles.meta}>{item.tags.join(', ')}</Text> : null}
        <Text style={styles.meta}>{item.status ?? 'Recorded'}{item.recurring ? ' · Recurring' : ''}{item.receiptUri ? ' · Receipt attached' : ''}</Text>
      </View>
      <Text style={styles.amount}>{money(item.amount)}</Text>
    </Pressable>)}
    {!history.rows.length ? <Text style={styles.meta}>{search ? 'No matching expenses.' : 'No expense records in your account.'}</Text> : null}
    {history.rows.length > limit ? <Pressable style={styles.more} onPress={() => setLimit(value => value + 20)}>
      <Text style={styles.text}>Show more expenses ({history.rows.length - limit} remaining)</Text>
    </Pressable> : null}
  </View>;
}

const makeStyles = (c: FinanceColors) => StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 14, padding: 16, gap: 10, marginBottom: 16 },
  title: { color: c.text, fontSize: 18, fontWeight: '700' },
  total: { color: c.danger, fontSize: 26, fontWeight: '800' },
  text: { color: c.text, fontSize: 14, fontWeight: '600' },
  meta: { color: c.textSecondary, fontSize: 12, marginTop: 4 },
  search: { backgroundColor: c.surfaceRaised, color: c.text, padding: 12, borderRadius: 10 },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.border },
  details: { flex: 1 },
  amount: { color: c.danger, fontWeight: '700' },
  more: { paddingVertical: 14, alignItems: 'center' },
});
