import { Text } from '@/components/accessible-text';
import { useAccountFinance } from '@/components/providers/account-finance';
import { useFinanceColors, useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { useFocusEffect } from 'expo-router';
import { type PropsWithChildren, useState, useCallback } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppSidebar } from '@/components/navigation/app-sidebar';

export function FinancePage({
  children,
  title,
  subtitle,
  scroll = true,
  showSync = true,
  onRefresh,
  refreshing,
}: PropsWithChildren<{
  title: string;
  subtitle: string;
  scroll?: boolean;
  showSync?: boolean;
  onRefresh?: () => Promise<void>;
  refreshing?: boolean;
}>) {
  const { refresh, isLoading, lastUpdatedAt, syncError } = useAccountFinance();
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const colors = useFinanceColors();
  const styles = useThemedStyles(makePageStyles);
  const updatedLabel = lastUpdatedAt
    ? new Date(lastUpdatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Open navigation"
          style={styles.menuButton}
          onPress={() => setSidebarOpen(true)}
        >
          <Text style={styles.menuText}>☰</Text>
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {showSync && (
            <Text style={[styles.sync, syncError && styles.syncError]}>
              {isLoading
                ? 'Loading device data…'
                : (syncError ??
                  (updatedLabel
                    ? `Updated ${updatedLabel}`
                    : 'Stored on this device'))}
            </Text>
          )}
          {showSync && syncError ? (
            <Pressable
              accessibilityRole="button"
              onPress={refresh}
              style={{ paddingVertical: 12 }}
            >
              <Text style={{ color: colors.link }}>Reload device data</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {scroll ? (
          <ScrollView
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={refreshing ?? isLoading}
                onRefresh={onRefresh ?? refresh}
                tintColor={colors.accent}
              />
            }
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </KeyboardAvoidingView>
      <AppSidebar visible={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </SafeAreaView>
  );
}

const makeFinancePageStyles = (c: FinanceColors) => StyleSheet.create({
  card: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: 14,
  },
  cardTitle: {
    color: c.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  emptyTitle: {
    color: c.text,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyText: {
    color: c.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 7,
  },
  row: {
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTitle: { color: c.text, fontSize: 15, fontWeight: '700', flex: 1 },
  rowValue: { color: c.text, fontSize: 15, fontWeight: '700' },
  rowMeta: { color: c.textSecondary, fontSize: 13, marginTop: 5 },
  primaryButton: {
    backgroundColor: c.accent,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryButtonText: { color: c.accentText, fontSize: 15, fontWeight: '800' },
});

export function useFinancePageStyles() {
  return useThemedStyles(makeFinancePageStyles);
}

const makePageStyles = (c: FinanceColors) => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: c.background },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 10,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  menuButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  menuText: { color: c.textSecondary, fontSize: 20 },
  headerText: { flex: 1 },
  title: { color: c.text, fontSize: 25, fontWeight: '800' },
  subtitle: { color: c.textSecondary, fontSize: 14, marginTop: 3 },
  sync: { color: c.success, fontSize: 12, marginTop: 7 },
  syncError: { color: c.warning },
  content: { padding: 10, paddingBottom: 110, gap: 12 },
});
