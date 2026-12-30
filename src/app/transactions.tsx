import { displayDate } from '@/lib/finance';
import { Text, TextInput } from '@/components/accessible-text';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, SectionList, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { FinancePage } from '@/components/layout/finance-page';
import { MonthPicker } from '@/components/month-picker';
import { useAccountFinance } from '@/components/providers/account-finance';
import { useFinanceColors, useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { filterTransactions } from '@/lib/transaction-filters';

function TransactionsScreen() {
  const router = useRouter();
  const colors = useFinanceColors();
  const styles = useThemedStyles(makeStyles);
  const { transactions, selectedMonth, isLoading, refresh, currency } = useAccountFinance();
  const [period, setPeriod] = useState<'all' | 'month'>('all');
  const [search, setSearch] = useState('');
  const [type, setType] = useState<'all' | 'expense' | 'income'>('all');
  const [ascending, setAscending] = useState(false);
  const filtered = useMemo(
    () => filterTransactions(transactions, {
      month: period === 'month' ? selectedMonth : undefined,
      type, search, ascending,
    }),
    [transactions, period, selectedMonth, type, search, ascending],
  );
  const sections = useMemo(() => {
    const groups = new Map<string, typeof filtered>();
    for (const item of filtered)
      groups.set(item.date, [...(groups.get(item.date) ?? []), item]);
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [filtered]);
  return (
    <FinancePage
      title="Transactions"
      subtitle={`${filtered.length} records · ${period === 'all' ? 'All dates' : selectedMonth}`}
      scroll={false}
    >
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refresh}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.filters}>
              {(['all', 'month'] as const).map(value => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: period === value }}
                  style={[styles.chip, period === value && styles.selected]}
                  onPress={() => setPeriod(value)}
                >
                  <Text style={styles.text}>{value === 'all' ? 'All dates' : 'By month'}</Text>
                </Pressable>
              ))}
            </View>
            {period === 'month' ? <MonthPicker /> : null}
            <Pressable

              style={styles.add}
              onPress={() => router.push('/expense-add')}
            >
              <Text style={styles.addText}>Add transaction</Text>
            </Pressable>
            <TextInput
              accessibilityLabel="Search transactions"
              value={search}
              onChangeText={setSearch}
              style={styles.search}
              placeholder="Search description, merchant, category or tags"
              placeholderTextColor={colors.textSecondary}
            />
            <View style={styles.filters}>
              {(['all', 'expense', 'income'] as const).map((value) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: type === value }}
                  key={value}
                  style={[styles.chip, type === value && styles.selected]}
                  onPress={() => setType(value)}
                >
                  <Text style={styles.text}>
                    {value === 'all'
                      ? 'All types'
                      : value === 'expense'
                        ? 'Expenses'
                        : 'Income'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              style={styles.sort}
              onPress={() => setAscending(!ascending)}
            >
              <Text style={styles.meta}>
                {ascending ? 'Oldest first' : 'Newest first'} · Tap to change
              </Text>
            </Pressable>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.date}>
            {displayDate(section.title)}
          </Text>
        )}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            style={styles.row}
            onPress={() =>
              router.push({
                pathname: '/transaction-detail',
                params: { id: item.id },
              })
            }
          >
            <View style={styles.description}>
              <Text style={styles.text}>{item.description}</Text>
              <Text style={styles.meta}>
                {item.merchant ? `${item.merchant} · ` : ''}
                {item.category}

              </Text>
            </View>
            <Text
              style={[styles.amount, item.type === 'income' && styles.income]}
            >
              {item.type === 'income' ? '+' : '−'}{new Intl.NumberFormat('en-PH', { style: 'currency', currency }).format(item.amount)}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {isLoading
              ? 'Loading transactions…'
              : search
                ? 'No matches. Try a different search.'
                : 'No transactions match the selected filters in your account.'}
          </Text>
        }
      />
    </FinancePage>
  );
}
const makeStyles = (c: FinanceColors) => StyleSheet.create({
  list: { padding: 16, paddingBottom: 100 },
  header: { gap: 12 },
  add: {
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: c.accent,
  },
  addText: { color: c.accentText, fontSize: 16, fontWeight: '800' },
  search: {
    padding: 14,
    fontSize: 15,
    color: c.text,
    backgroundColor: c.surfaceRaised,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  filters: { flexDirection: 'row', gap: 8 },
  chip: { padding: 13, backgroundColor: c.surfaceRaised, borderRadius: 10 },
  selected: { backgroundColor: c.selectedSurface },
  sort: { minHeight: 44, justifyContent: 'center' },
  text: { color: c.text, fontSize: 15, fontWeight: '600' },
  meta: { color: c.textSecondary, fontSize: 13, marginTop: 5 },
  date: { color: c.textSecondary, fontSize: 14, marginTop: 22, marginBottom: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: c.border,
    gap: 12,
  },
  description: { flex: 1 },
  amount: { color: c.danger, fontSize: 15, fontWeight: '700' },
  income: { color: c.income },
  empty: {
    color: c.textSecondary,
    paddingVertical: 32,
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default function ScopedTransactions() { return <><TransactionsScreen /></>; }
