import { DateField } from '@/components/date-field';
import { Text, TextInput } from '@/components/accessible-text';
import { useAccountFinance } from '@/components/providers/account-finance';
import { useEffect, useState } from 'react';
import { Pressable, View, Linking } from 'react-native';
import { Image } from 'expo-image';
import { receiptDisplayUri } from '@/lib/receipt-file';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  FinancePage,
  useFinancePageStyles,
} from '@/components/layout/finance-page';
import { useFinanceColors } from '@/constants/finance-theme';
import { confirmAction } from '@/lib/confirm';
import { deleteTransaction, updateTransaction } from '@/lib/api';
import { validDate } from '@/lib/finance';
import { useFinanceStore } from '@/store/finance-store';
function TransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const styles = useFinancePageStyles();
  const colors = useFinanceColors();
  const { transactions, currency } = useAccountFinance();
  const setTransactions = useFinanceStore(state => state.setTransactions);
  const item = transactions.find((row) => row.id === id);
  const [form, setForm] = useState({
    description: item?.description ?? '',
    amount: String(item?.amount ?? ''),
    date: item?.date ?? '',
    category: item?.category ?? '',
    merchant: item?.merchant ?? '',
    tin: item?.customFields?.TIN ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const sourceReceipt = item?.receiptUri;
  const [receipt, setReceipt] = useState<{ source: string; uri: string } | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (
      sourceReceipt &&
      /^(file:|content:|data:image\/|blob:)/.test(sourceReceipt) &&
      !/\.pdf(?:\?|$)/i.test(sourceReceipt)
    ) {
      void receiptDisplayUri(sourceReceipt)
        .then((uri) => { if (!cancelled) setReceipt({ source: sourceReceipt, uri }); })
        .catch(() => { if (!cancelled) setReceipt(null); });
    }
    return () => { cancelled = true; };
  }, [sourceReceipt]);
  const receiptUri = receipt && receipt.source === sourceReceipt ? receipt.uri : null;
  if (!item)
    return (
      <FinancePage title="Transaction" subtitle="This record is unavailable">
        <Text style={styles.emptyText}>
          Refresh your transactions and try again.
        </Text>
      </FinancePage>
    );
  const save = async () => {
    if (busy) return;
    if (
      !validDate(form.date) ||
      !form.description.trim() ||
      !form.category.trim() ||
      !Number.isFinite(Number(form.amount)) ||
      Number(form.amount) <= 0
    ) {
      setMessage(
        'Enter a valid date, description, category and positive amount.',
      );
      return;
    }
    setBusy(true);
    try {
      const updated = await updateTransaction(id, {
        description: form.description, date: form.date, category: form.category, merchant: form.merchant,
        customFields: { ...item.customFields, TIN: form.tin },
        amount: Number(form.amount),
      });
      setTransactions(
        useFinanceStore
          .getState()
          .transactions.map((row) => (row.id === id ? updated : row)),
      );
      router.back();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not save changes. Please retry.');
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!(await confirmAction('Delete transaction?', 'This permanently removes this record.'))) return;
    setBusy(true);
    try {
      await deleteTransaction(id);
      setTransactions(
        useFinanceStore
          .getState()
          .transactions.filter((row) => row.id !== id),
      );
      router.back();
    } catch {
      setMessage('Could not delete. Please retry.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <FinancePage
      title="Transaction details"
      subtitle={item.type === 'income' ? 'Income' : 'Expense'}
    >
      <View style={styles.card}>
        {(Object.keys(form) as (keyof typeof form)[]).map((key) => (
          <View key={key} style={{ marginBottom: 14 }}>
            {key !== 'date' && <Text style={styles.rowTitle}>
              {key === 'amount'
                ? `Amount (${currency})`
                : key === 'merchant' ? 'Merchant or source' : key === 'tin' ? 'Merchant or source TIN' : key.charAt(0).toUpperCase() + key.slice(1)}
            </Text>}
            {key === 'date' ? <DateField label="Date" value={form.date} onChange={date => setForm({ ...form, date })} /> : <TextInput
              editable={!busy}
              accessibilityLabel={key}
              value={form[key]}
              onChangeText={(value) => setForm({ ...form, [key]: value })}
              keyboardType={key === 'amount' ? 'decimal-pad' : 'default'}
              style={{
                color: colors.text,
                backgroundColor: colors.input,
                padding: 14,
                borderRadius: 8,
                marginTop: 8,
                fontSize: 16,
              }}
            />}
          </View>
        ))}
      </View>
      {item.receiptUri &&
        /^(file:|content:|data:image\/|blob:)/.test(item.receiptUri) && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Receipt on this device</Text>
            {/\.pdf(?:\?|$)/i.test(item.receiptUri) ? (
              <Pressable onPress={() => Linking.openURL(item.receiptUri!)}>
                <Text style={{ color: colors.link }}>Open PDF</Text>
              </Pressable>
            ) : receiptUri ? (
              <Image
                source={{ uri: receiptUri }}
                cachePolicy="none"
                style={{ height: 300 }}
                contentFit="contain"
              />
            ) : (
              <Text style={styles.rowMeta}>Loading receipt…</Text>
            )}
            <Text style={styles.rowMeta}>
              Receipt files are currently stored on the device where they were
              attached.
            </Text>
          </View>
        )}
      {message ? (
        <Text accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {message}
        </Text>
      ) : null}
      <Pressable disabled={busy} style={styles.primaryButton} onPress={save}>
        <Text style={styles.primaryButtonText}>
          {busy ? 'Please wait…' : 'Save changes'}
        </Text>
      </Pressable>
      <Pressable
        disabled={busy}
        onPress={remove}
        style={{ padding: 18, alignItems: 'center' }}
      >
        <Text style={{ color: colors.danger, fontSize: 16 }}>
          Delete transaction
        </Text>
      </Pressable>
    </FinancePage>
  );
}

export default function ScopedTransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isLoading, transactions } = useAccountFinance();
  return <>{isLoading && !transactions.some(item => item.id === id)
    ? <FinancePage title="Transaction" subtitle="Loading record…" />
    : <TransactionDetail key={id} />}</>;
}
