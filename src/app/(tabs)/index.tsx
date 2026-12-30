import { Text } from '@/components/accessible-text';
import { SaveLogo } from '@/components/save-logo';
import { SaveDashboard } from '@/components/dashboard/save-dashboard';
import { MonthPicker } from '@/components/month-picker';
import { AppSidebar } from '@/components/navigation/app-sidebar';
import { useAccountFinance } from '@/components/providers/account-finance';
import { useFinanceColors, useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { dashboardFromTransactions, expenseHistory } from '@/lib/account-dashboard';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function DashboardScreen() {
  const router = useRouter();
  const colors = useFinanceColors();
  const styles = useThemedStyles(makeStyles);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { transactions, budgets, selectedMonth, isLoading: loading,
    syncError: error, lastUpdatedAt, refresh } = useAccountFinance();
  const data = useMemo(() => dashboardFromTransactions(selectedMonth, transactions, budgets), [selectedMonth, transactions, budgets]);
  const allExpenses = useMemo(() => expenseHistory(transactions, 'PHP'), [transactions]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  const openRecords = () => router.push('/transactions');
  const syncMessage = loading ? 'Loading…' : error ?? (lastUpdatedAt
    ? `Updated ${new Date(lastUpdatedAt).toLocaleTimeString()}` : 'Stored on this device');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.topBar}>
        <Pressable accessibilityLabel="Open navigation" style={styles.iconButton} onPress={() => setSidebarOpen(true)}>
          <Text style={styles.iconText}>☰</Text>
        </Pressable>
        <SaveLogo size={32} />
        <View style={{ flex: 1 }}><Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>SAVE · My finances</Text></View>
        <Pressable accessibilityLabel="Transactions" style={{ padding: 12 }} onPress={openRecords}>
          <Text style={{ color: colors.link }}>Records</Text>
        </Pressable>
      </View>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.accent} />}>
        <Text accessibilityLiveRegion="polite" style={{ color: colors.textSecondary, padding: 12 }}>{syncMessage}</Text>
        {error ? <View style={{ padding: 16 }}><Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text>
          <Pressable onPress={() => void refresh()} style={{ paddingVertical: 12 }}><Text style={{ color: colors.link }}>Reload device data</Text></Pressable></View> : null}
        <Text style={{ color: colors.text, fontWeight: '700', padding: 12 }}>Monthly overview</Text>
        <MonthPicker />
        <SaveDashboard
          monthKey={selectedMonth} accountName="My finances" currency="PHP"
          showBudgets budgets={data.budgets} transactions={data.transactions} totals={data.totals} allExpenses={allExpenses}
          transactionCounts={{ income: transactions.filter(item => item.type === 'income').length, expense: allExpenses.count }}
        />
      </ScrollView>
      <View style={styles.fabGroup}>
        <Pressable accessibilityLabel="Add transaction" style={styles.fab}
          onPress={() => router.push('/expense-add')}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>
      <AppSidebar visible={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </SafeAreaView>
  );
}

const makeStyles = (c: FinanceColors) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: c.background },
  topBar: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  iconButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { color: c.textSecondary, fontSize: 19 },
  modeSelector: {
    flex: 1,
    maxWidth: 205,
    height: 34,
    flexDirection: 'row',
    borderRadius: 18,
    backgroundColor: c.surface,
    padding: 3,
  },
  modeSelected: {
    flex: 1,
    borderRadius: 15,
    backgroundColor: c.surfaceRaised,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeOption: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  modeSelectedText: { color: c.text, fontSize: 10, fontWeight: '700' },
  modeText: { color: c.placeholder, fontSize: 10, fontWeight: '600' },
  plainButton: {
    width: 30,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plainIcon: { color: c.textMuted, fontSize: 18 },
  scrollView: { flex: 1 },
  content: { paddingHorizontal: 10, paddingTop: 12, paddingBottom: 130 },
  fabGroup: {
    position: 'absolute',
    right: 16,
    bottom: 20,
    gap: 10,
    alignItems: 'center',
  },
  secondaryFab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.surfaceRaised,
    borderWidth: 1,
    borderColor: c.borderStrong,
  },
  secondaryFabText: { color: c.accent, fontSize: 19 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.accent,
    elevation: 8,
    shadowColor: c.accent,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  fabText: {
    color: c.accentText,
    fontSize: 31,
    lineHeight: 33,
    fontWeight: '400',
  },
});
