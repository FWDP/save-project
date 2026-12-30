import { Text } from '@/components/accessible-text';
import { MonthPicker } from '@/components/month-picker';
import { exportFile } from '@/lib/export-file';
import { exportPdf } from '@/lib/export-pdf';
import { displayDate } from '@/lib/finance';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { FinancePage } from '@/components/layout/finance-page';
import { useAccountFinance } from '@/components/providers/account-finance';
import { useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { accountTransactionsCsv } from '@/lib/account-records';
import type { ApiTransaction } from '@/lib/api';

type PeriodAKey = 'month' | 'threeMonths' | 'sixMonths' | 'year';
type PeriodBKey = 'previousThisYear' | 'previousLastYear';
const PERIODS: { key: PeriodAKey; label: string }[] = [
  { key: 'month', label: 'Selected month' },
  { key: 'threeMonths', label: 'Last 3 months' },
  { key: 'sixMonths', label: 'Last 6 months' },
  { key: 'year', label: 'Year to date' },
];
const PERIOD_B_OPTIONS: { key: PeriodBKey; label: string }[] = [
  { key: 'previousThisYear', label: 'Previous This Year' },
  { key: 'previousLastYear', label: 'Previous Last Year' },
];

function rangeForA(key: PeriodAKey, selectedMonth: string) {
  const now = new Date(`${selectedMonth}-15T12:00:00`);
  const year = now.getFullYear();
  const month = now.getMonth();

  if (key === 'threeMonths') {
    const start = new Date(Date.UTC(year, month - 2, 1))
      .toISOString()
      .slice(0, 10);
    const end = new Date(Date.UTC(year, month + 1, 0))
      .toISOString()
      .slice(0, 10);
    return { start, end };
  }
  if (key === 'sixMonths') {
    const start = new Date(Date.UTC(year, month - 5, 1))
      .toISOString()
      .slice(0, 10);
    const end = new Date(Date.UTC(year, month + 1, 0))
      .toISOString()
      .slice(0, 10);
    return { start, end };
  }
  if (key === 'year') {
    const start = new Date(Date.UTC(year, 0, 1)).toISOString().slice(0, 10);
    const end = new Date(Date.UTC(year, month + 1, 0))
      .toISOString()
      .slice(0, 10);
    return { start, end };
  }
  const start = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const end = new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
  return { start, end };
}

function rangeForB(key: PeriodBKey, periodA: PeriodAKey, selectedMonth: string) {
  const rangeA = rangeForA(periodA, selectedMonth);
  const start = new Date(`${rangeA.start}T12:00:00Z`);
  const end = new Date(`${rangeA.end}T12:00:00Z`);

  if (key === 'previousLastYear') {
    return {
      start: new Date(Date.UTC(start.getUTCFullYear() - 1, start.getUTCMonth(), 1))
        .toISOString()
        .slice(0, 10),
      end: new Date(Date.UTC(end.getUTCFullYear() - 1, end.getUTCMonth() + 1, 0))
        .toISOString()
        .slice(0, 10),
    };
  }

  const durationMonths =
    periodA === 'year'
      ? end.getUTCMonth() + 1
      : periodA === 'sixMonths'
        ? 6
        : periodA === 'threeMonths'
          ? 3
          : 1;
  return {
    start: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() - durationMonths, 1))
      .toISOString()
      .slice(0, 10),
    end: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 0))
      .toISOString()
      .slice(0, 10),
  };
}

function inPeriod(item: ApiTransaction, start: string, end: string) {
  return item.date >= start && item.date <= end;
}

function stats(items: ApiTransaction[]) {
  const expenses = items.filter((item) => item.type === 'expense');
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  const categories = Object.entries(
    expenses.reduce<Record<string, number>>(
      (all, item) => ({
        ...all,
        [item.category]: (all[item.category] ?? 0) + item.amount,
      }),
      {},
    ),
  ).sort((a, b) => b[1] - a[1]);

  const merchants = Object.entries(
    expenses.reduce<Record<string, { count: number; total: number }>>(
      (all, item) => {
        const name = item.merchant?.trim() || item.description;
        const previous = all[name] ?? { count: 0, total: 0 };
        return {
          ...all,
          [name]: {
            count: previous.count + 1,
            total: previous.total + item.amount,
          },
        };
      },
      {},
    ),
  )
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 5);

  return {
    total,
    count: expenses.length,
    average: expenses.length ? total / expenses.length : 0,
    largest: Math.max(0, ...expenses.map((item) => item.amount)),
    categories,
    merchants,
  };
}

function ReportsScreen() {
  const styles = useThemedStyles(makeStyles);
  const { currency, isLoading, syncError } = useAccountFinance();
  const money = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency }).format(value);
  const { transactions, selectedMonth } = useAccountFinance();
  const [mode, setMode] = useState<'single' | 'compare'>('single');
  const [periodA, setPeriodA] = useState<PeriodAKey>('month');
  const [periodB, setPeriodB] = useState<PeriodBKey>('previousThisYear');
  const periodRangeA = rangeForA(periodA, selectedMonth);
  const periodRangeB = rangeForB(periodB, periodA, selectedMonth);

  const periodTransactionsA = useMemo(
    () => transactions
      .filter((item) => inPeriod(item, periodRangeA.start, periodRangeA.end))
      .sort((left, right) => right.date.localeCompare(left.date)),
    [periodRangeA.start, periodRangeA.end, transactions],
  );
  const periodTransactionsB = useMemo(
    () => transactions
      .filter((item) => inPeriod(item, periodRangeB.start, periodRangeB.end))
      .sort((left, right) => right.date.localeCompare(left.date)),
    [periodRangeB.start, periodRangeB.end, transactions],
  );
  const a = useMemo(
    () => stats(periodTransactionsA),
    [periodTransactionsA],
  );
  const b = useMemo(
    () => stats(periodTransactionsB),
    [periodTransactionsB],
  );

  const maxCategory = Math.max(
    1,
    ...a.categories.map((entry) => entry[1]),
    ...b.categories.map((entry) => entry[1]),
  );

  const exportCsv = async () => {
    if (isLoading || syncError) return;
    const csv = accountTransactionsCsv(transactions.filter(item => inPeriod(item, periodRangeA.start, periodRangeA.end)), currency);

    try {
      await exportFile(`save-report-${periodA}.csv`, csv, 'text/csv');
    } catch {
      Alert.alert(
        'Export failed',
        'The CSV could not be shared on this device.',
      );
    }
  };
  const exportReportPdf = async () => {
    if (isLoading || syncError) return;
    const rows: [string, string][] = [];
    const periods = mode === 'compare'
      ? [[periodA, a, 'Period A'], [periodB, b, 'Period B']] as const
      : [[periodA, a, PERIODS.find((item) => item.key === periodA)?.label ?? 'Period'] ] as const;
    for (const [key, summary, label] of periods) {
      rows.push(
        [`${label} · Period`, PERIODS.find((item) => item.key === key)?.label ?? PERIOD_B_OPTIONS.find((item) => item.key === key)?.label ?? key],
        [`${label} · Total spent`, money(summary.total)],
        [`${label} · Transactions`, String(summary.count)],
        [`${label} · Average`, money(summary.average)],
        [`${label} · Largest expense`, money(summary.largest)],
      );
      for (const [category, amount] of summary.categories) {
        rows.push([`${label} · ${category}`, money(amount)]);
      }
      const periodTransactions = key === periodA ? periodTransactionsA : periodTransactionsB;
      rows.push([`${label} · Transaction details`, `${periodTransactions.length} records`]);
      for (const item of periodTransactions) {
        rows.push(
          [`${label} · ${displayDate(item.date)} · ${item.description}`, `${item.type} · ${item.category} · ${item.merchant || 'No merchant'} · Merchant or source TIN: ${item.customFields?.TIN || '—'} · ${money(item.amount)}`],
        );
      }
    }
    try {
      await exportPdf(`save-report-${periodA}.pdf`, 'SAVE Spending Report', rows);
    } catch {
      Alert.alert('Export failed', 'The PDF could not be created or shared on this device.');
    }
  };

  return (
    <FinancePage title="Reports" subtitle="Personal Spending Analysis">
      <MonthPicker />
      <View style={styles.toolbar}>
        <View style={styles.segment}>
          <Pressable
            style={[styles.tab, mode === 'single' && styles.tabActive]}
            onPress={() => setMode('single')}
          >
            <Text style={styles.tabText}>Single</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, mode === 'compare' && styles.tabActive]}
            onPress={() => setMode('compare')}
          >
            <Text numberOfLines={1} style={styles.tabText}>Compare</Text>
          </Pressable>
        </View>
        <Pressable disabled={isLoading || !!syncError} style={styles.export} onPress={exportCsv}>
          <Text style={styles.exportText}>{'⇩ Export\nCSV'}</Text>
        </Pressable>
        <Pressable disabled={isLoading || !!syncError} style={styles.export} onPress={exportReportPdf}>
          <Text style={styles.exportText}>{'⇩ Export\nPDF'}</Text>
        </Pressable>
      </View>

      {mode === 'single' ? (
        <SinglePeriod value={periodA} onChange={setPeriodA} />
      ) : (
        <View style={styles.card}>
          <Text style={styles.periodLabel}>PERIOD A</Text>
          <PeriodButtons options={PERIODS} value={periodA} onChange={setPeriodA} />
          <View style={styles.divider} />
          <Text style={styles.periodLabel}>PERIOD B</Text>
          <PeriodButtons options={PERIOD_B_OPTIONS} value={periodB} onChange={setPeriodB} />
        </View>
      )}

      {mode === 'compare' ? <CompareSummary a={a} b={b} /> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {mode === 'single'
            ? `Spending by Category — ${PERIODS.find((item) => item.key === periodA)?.label}`
            : 'Category Breakdown'}
        </Text>
        {Array.from(
          new Set([
            ...a.categories.map(([name]) => name),
            ...(mode === 'compare' ? b.categories.map(([name]) => name) : []),
          ]),
        ).map((name) => {
          const av = a.categories.find(([key]) => key === name)?.[1] ?? 0;
          const bv = b.categories.find(([key]) => key === name)?.[1] ?? 0;
          return (
            <View key={name} style={styles.barRow}>
              <Text numberOfLines={2} style={styles.barLabel}>
                {name}
              </Text>
              <View style={styles.barArea}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${Math.max(av ? 3 : 0, (av / maxCategory) * 100)}%`,
                    },
                  ]}
                />
                {mode === 'compare' ? (
                  <View
                    style={[
                      styles.bar,
                      styles.barB,
                      {
                        width: `${Math.max(bv ? 3 : 0, (bv / maxCategory) * 100)}%`,
                      },
                    ]}
                  />
                ) : null}
              </View>
            </View>
          );
        })}
        {!a.categories.length && (mode === 'single' || !b.categories.length) ? (
          <Text style={styles.empty}>No expenses in the selected period.</Text>
        ) : null}
        {mode === 'compare' ? (
          <View style={styles.legend}>
            <Text style={styles.legendA}>■ Period A</Text>
            <Text style={styles.legendB}>■ Period B</Text>
          </View>
        ) : null}
      </View>

      {mode === 'single' ? (
        <>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Summary</Text>
            <Metric label="Total spent" value={money(a.total)} />
            <Metric label="Transactions" value={String(a.count)} />
            <Metric label="Avg per transaction" value={money(a.average)} />
            <Metric label="Largest expense" value={money(a.largest)} />
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Top Merchants</Text>
            {a.merchants.map(([name, value]) => (
              <View key={name} style={styles.metric}>
                <Text numberOfLines={1} style={styles.metricLabel}>
                  {name}
                </Text>
                <Text style={styles.count}>{value.count}×</Text>
                <Text style={styles.metricValue}>{money(value.total)}</Text>
              </View>
            ))}
            {!a.merchants.length ? (
              <Text style={styles.empty}>No merchant data in this period.</Text>
            ) : null}
          </View>
        </>
      ) : null}
      {mode === 'single' ? (
        <ReportTransactions title="Transactions in this report" items={periodTransactionsA} money={money} />
      ) : (
        <>
          <ReportTransactions title="Period A transactions" items={periodTransactionsA} money={money} />
          <ReportTransactions title="Period B transactions" items={periodTransactionsB} money={money} />
        </>
      )}
    </FinancePage>
  );
}

function ReportTransactions({
  title,
  items,
  money,
}: {
  title: string;
  items: ApiTransaction[];
  money: (amount: number) => string;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title} · {items.length}</Text>
      {items.length ? items.map((item) => (
        <View key={item.id} style={styles.transactionRow}>
          <View style={styles.transactionDetails}>
            <Text style={styles.transactionDescription}>{item.description}</Text>
            <Text style={styles.transactionMeta}>
              {displayDate(item.date)} · {item.type} · {item.category}{item.merchant ? ` · ${item.merchant}` : ''}
            </Text>
          </View>
          <Text style={[styles.transactionAmount, item.type === 'income' && styles.incomeAmount]}>
            {item.type === 'income' ? '+' : '−'}{money(item.amount)}
          </Text>
        </View>
      )) : (
        <Text style={styles.empty}>No transactions in this period.</Text>
      )}
    </View>
  );
}

function SinglePeriod({
  value,
  onChange,
}: {
  value: PeriodAKey;
  onChange: (value: PeriodAKey) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.periodLabel}>PERIOD</Text>
      <PeriodButtons options={PERIODS} value={value} onChange={onChange} />
    </View>
  );
}

function PeriodButtons<Key extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { key: Key; label: string }[];
  value: Key;
  onChange: (value: Key) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.periods}>
      {options.map((period) => (
        <Pressable
          key={period.key}
          style={[styles.pill, value === period.key && styles.pillActive]}
          onPress={() => onChange(period.key)}
        >
          <Text style={styles.pillText}>{period.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function CompareSummary({
  a,
  b,
}: {
  a: ReturnType<typeof stats>;
  b: ReturnType<typeof stats>;
}) {
  const styles = useThemedStyles(makeStyles);
  const { currency } = useAccountFinance();
  const money = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency }).format(value);
  const rows: [string, number, number, (n: number) => string][] = [
    ['Total Spent', a.total, b.total, money],
    ['Transactions', a.count, b.count, String],
    ['Avg / Transaction', a.average, b.average, money],
    ['Largest Expense', a.largest, b.largest, money],
  ];

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Summary Comparison</Text>
      <View style={styles.compareHead}>
        <Text style={styles.compareMetric}>Metric</Text>
        <Text style={styles.compareA}>Period A</Text>
        <Text style={styles.compareB}>Period B</Text>
        <Text style={styles.change}>Change</Text>
      </View>
      {rows.map(([label, av, bv, format]) => {
        const delta = bv ? (av - bv) / bv : av ? 1 : 0;
        return (
          <View key={label} style={styles.compareRow}>
            <Text style={styles.compareMetric}>{label}</Text>
            <Text style={styles.compareA}>{format(av)}</Text>
            <Text style={styles.compareB}>{format(bv)}</Text>
            <Text
              style={[
                styles.change,
                delta > 0 ? styles.negative : styles.positive,
              ]}
            >
              {delta > 0 ? '↑' : '↓'} {Math.abs(delta * 100).toFixed(1)}%
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (c: FinanceColors) => StyleSheet.create({
  toolbar: { flexDirection: 'row', gap: 9 },
  segment: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 9,
    overflow: 'hidden',
  },
  tab: { flex: 1, minWidth: 76, alignItems: 'center', paddingVertical: 12 },
  tabActive: { backgroundColor: c.accent },
  tabText: { color: c.text, fontWeight: '700' },
  export: {
    borderWidth: 1,
    borderColor: c.borderStrong,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  exportText: { textAlign: 'center', color: c.text, fontWeight: '700' },
  card: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: 15,
    gap: 12,
  },
  cardTitle: { color: c.text, fontWeight: '800', fontSize: 14 },
  periodLabel: { color: c.textMuted, fontSize: 11, fontWeight: '800' },
  periods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    borderWidth: 1,
    borderColor: c.borderStrong,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  pillActive: { backgroundColor: c.accent, borderColor: c.accent },
  pillText: { color: c.text, fontSize: 11, fontWeight: '700' },
  divider: { height: 1, backgroundColor: c.border, marginVertical: 7 },
  metric: { flexDirection: 'row', alignItems: 'center', minHeight: 34 },
  metricLabel: { color: c.textSecondary, flex: 1 },
  metricValue: { color: c.text, fontWeight: '800' },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  transactionDetails: { flex: 1, gap: 4 },
  transactionDescription: { color: c.text, fontSize: 13, fontWeight: '700' },
  transactionMeta: { color: c.textMuted, fontSize: 11, lineHeight: 16 },
  transactionAmount: { color: c.text, fontWeight: '800', fontSize: 12 },
  incomeAmount: { color: c.income },
  count: { color: c.textMuted, marginRight: 10 },
  barRow: { flexDirection: 'row', alignItems: 'center', minHeight: 50 },
  barLabel: {
    width: 112,
    textAlign: 'right',
    paddingRight: 12,
    color: c.text,
    fontSize: 11,
  },
  barArea: { flex: 1, gap: 4 },
  bar: { height: 15, borderRadius: 4, backgroundColor: c.blue },
  barB: { backgroundColor: c.accent },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
  legendA: { color: c.blue, fontSize: 11 },
  legendB: { color: c.accent, fontSize: 11 },
  empty: { color: c.textMuted, textAlign: 'center', padding: 15 },
  compareHead: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    paddingVertical: 9,
  },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    paddingVertical: 12,
  },
  compareMetric: { flex: 1.4, color: c.textSecondary, fontSize: 10 },
  compareA: {
    flex: 1,
    textAlign: 'right',
    color: c.blue,
    fontSize: 10,
    fontWeight: '700',
  },
  compareB: { flex: 1, textAlign: 'right', color: c.accent, fontSize: 10 },
  change: { flex: 0.9, textAlign: 'right', color: c.textMuted, fontSize: 9 },
  positive: { color: c.income },
  negative: { color: c.danger },
});

export default function ScopedReports() { return <><ReportsScreen /></>; }
