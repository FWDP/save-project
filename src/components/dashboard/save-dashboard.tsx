import { Text } from '@/components/accessible-text';
import { useFinanceColors } from '@/constants/finance-theme';
import { budgetSpent, merchantTotals, totalBudgetSpent } from '@/lib/finance';
import { currencyDigits } from '@/lib/money';
import { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import type { ApiBudget, ApiTransaction } from '@/lib/api';

type DashboardTotals = {
  income: number;
  expenses: number;
  balance: number;
};

type SaveDashboardProps = {
  monthKey: string;
  accountName?: string;
  currency?: string;
  showBudgets?: boolean;
  transactions: ApiTransaction[];
  budgets: ApiBudget[];
  totals: DashboardTotals;
  allExpenses: { total: number; count: number; pending: number; rejected: number };
  transactionCounts: { income: number; expense: number };
};

function useDashboardPalette() {
  const c = useFinanceColors();
  return useMemo(() => ({
    background: c.background,
    surface: c.surface,
    surfaceRaised: c.surfaceRaised,
    border: c.border,
    text: c.text,
    muted: c.textSecondary,
    blue: c.blue,
    blueDim: c.infoSurface,
    green: c.success,
    red: c.dangerStrong,
    purple: c.purple,
    cyan: c.cyan,
    orange: c.orange,
    pink: c.pink,
    gold: c.accent,
    accentText: c.accentText,
  }), [c]);
}

type DashboardPalette = ReturnType<typeof useDashboardPalette>;

function MetricCard({
  label,
  value,
  accent,
  icon,
  note,
}: {
  label: string;
  value: string;
  accent: string;
  icon: string;
  note: string;
}) {
  const palette = useDashboardPalette();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  return (
    <View style={styles.metricCard}>
      <View style={styles.metricTopRow}>
        <View style={styles.metricTextWrap}>
          <Text style={styles.metricLabel}>{label}</Text>
          <Text
            numberOfLines={1}
            style={[styles.metricValue, { color: accent }]}
          >
            {value}
          </Text>
        </View>
        <View style={[styles.metricIcon, { backgroundColor: `${accent}18` }]}>
          <Text style={[styles.metricIconText, { color: accent }]}>{icon}</Text>
        </View>
      </View>
      <Text numberOfLines={1} style={styles.metricNote}>
        {note}
      </Text>
    </View>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const palette = useDashboardPalette();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function SaveDashboard({
  monthKey,
  accountName = 'Personal finances',
  currency = 'PHP',
  showBudgets = true,
  budgets,
  transactions,
  totals,
  allExpenses,
  transactionCounts,
}: SaveDashboardProps) {
  const palette = useDashboardPalette();
  const styles = useMemo(() => makeStyles(palette), [palette]);
  const categoryColors = [palette.cyan, palette.orange, palette.gold, palette.pink, palette.blue];
  const formatMoney = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency }).format(value);
  const { width } = useWindowDimensions();
  const isWide = width >= 760;
  const month = useMemo(() => new Date(`${monthKey}-15T12:00:00`), [monthKey]);
  const monthLabel = month.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const currentMonthStr = monthKey;

  const expenses = useMemo(
    () => transactions.filter((transaction) => transaction.type === 'expense'),
    [transactions],
  );

  const spendingByCategory = useMemo(() => {
    const values = new Map<string, number>();
    for (const transaction of expenses) {
      if (transaction.date.startsWith(currentMonthStr)) {
        values.set(
          transaction.category,
          (values.get(transaction.category) ?? 0) + transaction.amount,
        );
      }
    }
    return [...values.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [currentMonthStr, expenses]);

  const dailySpending = useMemo(() => {
    const values = new Map<string, number>();
    for (const transaction of expenses) {
      if (transaction.date.startsWith(currentMonthStr)) {
        values.set(
          transaction.date,
          (values.get(transaction.date) ?? 0) + transaction.amount,
        );
      }
    }
    return [...values.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7);
  }, [currentMonthStr, expenses]);

  const topMerchants = useMemo(
    () => merchantTotals(expenses, currencyDigits(currency)).slice(0, 5),
    [expenses, currency],
  );

  const spentDates = useMemo(
    () =>
      new Set(
        expenses
          .filter((t) => t.date.startsWith(currentMonthStr))
          .map((transaction) => Number(transaction.date.slice(-2))),
      ),
    [currentMonthStr, expenses],
  );

  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const firstWeekday = new Date(
    month.getFullYear(),
    month.getMonth(),
    1,
  ).getDay();
  const calendarCells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const selectedDay = Math.max(...spentDates, 1);
  const budgetTotal = budgets.reduce((sum, budget) => sum + budget.limit, 0);
  // Compare only spending in categories that actually have a budget. Expenses
  // in unbudgeted categories remain visible elsewhere but cannot inflate this
  // budget progress indicator.
  const budgetedSpent = totalBudgetSpent(budgets, transactions, currentMonthStr);
  const spendPercent = budgetTotal ? (budgetedSpent / budgetTotal) * 100 : 0;
  const maxCategorySpend = Math.max(
    ...spendingByCategory.map(([, amount]) => amount),
    1,
  );
  const maxDailySpend = Math.max(
    ...dailySpending.map(([, amount]) => amount),
    1,
  );
  const highestMerchantSpend = Math.max(
    ...topMerchants.map((transaction) => transaction.amount),
    1,
  );

  return (
    <View style={styles.dashboard}>
      <View style={styles.pageHeading}>
        <Text style={styles.pageTitle}>Dashboard</Text>
        <Text style={styles.pageSubtitle}>
          {accountName} · {currency} — {monthLabel}
        </Text>
      </View>



      <View style={[styles.metricGrid, isWide && styles.metricGridWide]}>
        <MetricCard
          label="Monthly income"
          value={formatMoney(totals.income)}
          accent={palette.text}
          icon="↗"
          note={`${transactions.filter(item => item.type === 'income').length} income records this month`}
        />
        <MetricCard
          label="Total expenses"
          value={formatMoney(allExpenses.total)}
          accent={palette.text}
          icon="↘"
          note={`All dates · ${allExpenses.count} records${allExpenses.rejected ? ' · rejected excluded' : ''}`}
        />
        <MetricCard
          label="Monthly net balance"
          value={formatMoney(totals.balance)}
          accent={totals.balance < 0 ? palette.red : palette.green}
          icon="▣"
          note={
            totals.balance < 0 ? 'Deficit this month' : 'Remaining this month'
          }
        />
        <MetricCard
          label="Transactions"
          value={String(transactionCounts.income + transactionCounts.expense)}
          accent={palette.text}
          icon="⌁"
          note={`All dates · ${transactionCounts.income} income · ${transactionCounts.expense} expenses`}
        />
      </View>

      {showBudgets ? <View style={styles.pacingCard}>
        <View style={styles.pacingHeader}>
          <View style={styles.pacingIcon}>
            <Text style={styles.pacingIconText}>⌁</Text>
          </View>
          <View style={styles.pacingText}>
            <Text style={styles.pacingTitle}>{`Monthly Budget - ${monthLabel}`}</Text>

            <Text style={styles.pacingMeta}>
              {formatMoney(budgetedSpent)} spent · {Math.round(spendPercent)}% of budget
            </Text>
          </View>
        </View>
        <View style={styles.insightBubble}>
          <Text style={styles.insightText}>
            {!budgetTotal
              ? 'Set a monthly budget to track your spending'
              : spendPercent > 100
                ? `${formatMoney(budgetedSpent - budgetTotal)} over budget`
                : `${formatMoney(budgetTotal - budgetedSpent)} remaining this month`}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.min(spendPercent, 100)}%` }]} />
        </View>
        <View style={styles.progressLabels}>
          <Text style={styles.progressLabel}>{formatMoney(budgetedSpent)} spent</Text>
          <Text style={styles.progressLabel}>Budget: {formatMoney(budgetTotal)}</Text>
        </View>
      </View> : null}

      {showBudgets ? <SectionCard title={`Budget Progress - ${monthLabel}`}>
        {budgets.map((budget, index) => {
          const used = budgetSpent(budget, transactions, currentMonthStr);
          const percent = budget.limit > 0 ? (used / budget.limit) * 100 : 0;
          const color = categoryColors[index % categoryColors.length];
          return (
            <View key={budget.id} style={styles.budgetRow}>
              <View style={styles.budgetHeading}>
                <View style={styles.budgetNameWrap}>
                  <View
                    style={[styles.budgetDot, { backgroundColor: color }]}
                  />
                  <Text style={styles.budgetName}>{budget.category}</Text>
                </View>
                <Text style={styles.budgetAmount}>
                  {formatMoney(used)} / {formatMoney(budget.limit)}
                </Text>
              </View>
              <View style={styles.budgetMeta}>
                <Text style={styles.budgetRemaining}>
                  {Math.max(100 - Math.round(percent), 0)}% remaining
                </Text>
                <Text style={styles.budgetPercent}>{Math.round(percent)}%</Text>
              </View>
              <View style={styles.budgetTrack}>
                <View
                  style={[
                    styles.budgetFill,
                    {
                      width: `${Math.min(percent, 100)}%`,
                      backgroundColor: color,
                    },
                  ]}
                />
              </View>
            </View>
          );
        })}
        {!budgets.length ? (
          <Text style={styles.emptyText}>No budget data is available yet.</Text>
        ) : null}
      </SectionCard> : null}

      <View
        style={[styles.sectionColumns, isWide && styles.sectionColumnsWide]}
      >
        <View style={styles.sectionColumn}>
          <SectionCard title={`Monthly Spending — ${monthLabel}`}>
            <View style={styles.weekHeader}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                <Text key={`${day}-${index}`} style={styles.weekday}>
                  {day}
                </Text>
              ))}
            </View>
            <View style={styles.calendarGrid}>
              {calendarCells.map((day, index) => (
                <View
                  key={`${day ?? 'blank'}-${index}`}
                  style={[
                    styles.calendarDay,
                    day != null &&
                      spentDates.has(day) &&
                      styles.calendarDaySpent,
                    day === selectedDay && styles.calendarDaySelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.calendarDayText,
                      day === selectedDay && styles.calendarDayTextSelected,
                    ]}
                  >
                    {day ?? ''}
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.legendText}>
              Highlighted dates have recorded spending.
            </Text>
          </SectionCard>
        </View>

        <View style={styles.sectionColumn}>
          <SectionCard title="Spending by Category">
            <View style={styles.categoryChart}>
              {(spendingByCategory.length
                ? spendingByCategory
                : [['No spending', 0] as [string, number]]
              ).map(([category, amount], index) => (
                <View key={category} style={styles.categoryRow}>
                  <Text numberOfLines={1} style={styles.categoryLabel}>
                    {category}
                  </Text>
                  <View style={styles.categoryTrack}>
                    <View
                      style={[
                        styles.categoryBar,
                        {
                          width: `${Math.max((amount / maxCategorySpend) * 100, amount ? 8 : 0)}%`,
                          backgroundColor:
                            categoryColors[index % categoryColors.length],
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          </SectionCard>
        </View>
      </View>

      <SectionCard title="Daily Spending">
        <View style={styles.dailyChart}>
          {(dailySpending.length
            ? dailySpending
            : [['', 0] as [string, number]]
          ).map(([date, amount]) => (
            <View key={date || 'empty'} style={styles.dailyBarSlot}>
              <View style={styles.dailyBarArea}>
                <View
                  style={[
                    styles.dailyBar,
                    {
                      height: `${Math.max((amount / maxDailySpend) * 100, amount ? 6 : 0)}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.dailyLabel}>
                {date
                  ? new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'No data'}
              </Text>
            </View>
          ))}
        </View>
      </SectionCard>

      <SectionCard title="Top Merchants">
        {topMerchants.length ? (
          topMerchants.map((transaction) => (
            <View key={transaction.name} style={styles.merchantRow}>
              <View style={styles.merchantHeading}>
                <Text numberOfLines={1} style={styles.merchantName}>
                  {transaction.name}
                </Text>
                <Text style={styles.merchantAmount}>
                  {formatMoney(transaction.amount)} · {transaction.count}×
                </Text>
              </View>
              <View style={styles.merchantTrack}>
                <View
                  style={[
                    styles.merchantFill,
                    {
                      width: `${Math.max((transaction.amount / highestMerchantSpend) * 100, 5)}%`,
                    },
                  ]}
                />
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Transactions will appear here.</Text>
        )}
      </SectionCard>


    </View>
  );
}

const makeStyles = (palette: DashboardPalette) => StyleSheet.create({
  dashboard: { gap: 14, width: '100%', maxWidth: 980, alignSelf: 'center' },
  pageHeading: { gap: 3, marginBottom: 2 },
  pageTitle: {
    color: palette.text,
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '800',
  },
  pageSubtitle: { color: palette.muted, fontSize: 12 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metricGridWide: { gap: 12 },
  metricCard: {
    width: '48%',
    flexGrow: 1,
    minWidth: 145,
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 11,
    padding: 13,
  },
  metricTopRow: { flexDirection: 'row', alignItems: 'flex-start' },
  metricTextWrap: { flex: 1, minWidth: 0 },
  metricLabel: {
    color: palette.muted,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.35,
  },
  metricValue: {
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '800',
    marginTop: 3,
  },
  metricIcon: {
    width: 31,
    height: 31,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  metricIconText: { fontSize: 17, fontWeight: '700' },
  metricNote: { color: palette.muted, fontSize: 13, marginTop: 5 },
  pacingCard: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderWidth: 1,
    borderLeftColor: palette.blue,
    borderLeftWidth: 3,
    borderRadius: 11,
    padding: 13,
  },
  pacingHeader: { flexDirection: 'row', alignItems: 'center' },
  pacingIcon: {
    width: 31,
    height: 31,
    borderRadius: 8,
    backgroundColor: palette.blueDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pacingIconText: { color: palette.blue, fontWeight: '800' },
  pacingText: { marginLeft: 10, flex: 1 },
  pacingTitle: { color: palette.text, fontSize: 13, fontWeight: '700' },
  pacingMeta: { color: palette.muted, fontSize: 13, marginTop: 2 },
  insightBubble: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: palette.blueDim,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  insightText: { color: palette.blue, fontSize: 13, fontWeight: '600' },
  progressTrack: {
    height: 6,
    backgroundColor: palette.border,
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 14,
  },
  progressFill: {
    height: '100%',
    backgroundColor: palette.blue,
    borderRadius: 10,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressLabel: { color: palette.muted, fontSize: 12 },
  sectionColumns: { gap: 14 },
  sectionColumnsWide: { flexDirection: 'row', alignItems: 'stretch' },
  sectionColumn: { flex: 1 },
  sectionCard: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderWidth: 1,
    borderRadius: 11,
    padding: 13,
  },
  sectionTitle: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 16,
  },
  weekHeader: { flexDirection: 'row', marginBottom: 7 },
  weekday: {
    width: '14.285%',
    color: palette.muted,
    fontSize: 12,
    textAlign: 'center',
  },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 },
  calendarDay: {
    width: '14.285%',
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
  },
  calendarDaySpent: { backgroundColor: palette.surfaceRaised },
  calendarDaySelected: { backgroundColor: palette.blue },
  calendarDayText: { color: palette.muted, fontSize: 12 },
  calendarDayTextSelected: { color: palette.accentText, fontWeight: '800' },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 4,
    marginTop: 14,
  },
  legendText: { color: palette.muted, fontSize: 8, marginHorizontal: 2 },
  legendSquare: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: palette.blue,
  },
  categoryChart: { gap: 13, paddingVertical: 4 },
  categoryRow: { flexDirection: 'row', alignItems: 'center' },
  categoryLabel: {
    width: 78,
    color: palette.muted,
    fontSize: 13,
    textAlign: 'right',
    marginRight: 10,
  },
  categoryTrack: { height: 19, flex: 1 },
  categoryBar: { height: '100%', borderRadius: 3 },
  dailyChart: {
    height: 175,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
    borderBottomColor: palette.border,
    borderBottomWidth: 1,
  },
  dailyBarSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  dailyBarArea: { flex: 1, width: '70%', justifyContent: 'flex-end' },
  dailyBar: {
    width: '100%',
    backgroundColor: palette.blue,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  dailyLabel: { height: 25, color: palette.muted, fontSize: 8, paddingTop: 6 },
  merchantRow: { marginBottom: 12 },
  merchantHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 5,
  },
  merchantName: { color: palette.text, fontSize: 13, fontWeight: '600', flex: 1 },
  merchantAmount: { color: palette.text, fontSize: 13, fontWeight: '700' },
  merchantTrack: {
    height: 4,
    backgroundColor: palette.border,
    borderRadius: 5,
    overflow: 'hidden',
  },
  merchantFill: {
    height: '100%',
    backgroundColor: palette.blue,
    borderRadius: 5,
  },
  emptyText: { color: palette.muted, fontSize: 11 },
  budgetRow: { marginBottom: 16 },
  budgetHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  budgetNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  budgetDot: { width: 7, height: 7, borderRadius: 4 },
  budgetName: { color: palette.text, fontSize: 11, fontWeight: '600' },
  budgetAmount: { color: palette.muted, fontSize: 12 },
  budgetMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 5,
  },
  budgetRemaining: { color: palette.muted, fontSize: 8 },
  budgetPercent: { color: palette.muted, fontSize: 8 },
  budgetTrack: {
    height: 4,
    borderRadius: 5,
    backgroundColor: palette.border,
    overflow: 'hidden',
  },
  budgetFill: { height: '100%', borderRadius: 5 },
});
