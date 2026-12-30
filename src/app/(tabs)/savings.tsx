import { displayDate , validDate } from '@/lib/finance';
import { Text, TextInput } from '@/components/accessible-text';
import { DateField } from '@/components/date-field';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, View } from 'react-native';

import {
    FinancePage,
    useFinancePageStyles,
} from '@/components/layout/finance-page';
import { useFinanceColors, useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { confirmAction } from '@/lib/confirm';
import {
    createSavingsGoal,
    deleteSavingsGoal,
    fetchSavingsGoals,
    type ApiSavingsGoal,
} from '@/lib/api';

function SavingsScreen() {
  const styles = useFinancePageStyles();
  const colors = useFinanceColors();
  const localStyles = useThemedStyles(makeLocalStyles);
  const [goals, setGoals] = useState<ApiSavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    targetAmount: '',
    targetDate: '',
    asset: 'PHP',
  });
  const [message, setMessage] = useState<string | null>(null);
  const refreshInProgress = useRef(false);
  const isMounted = useRef(true);

  const loadGoals = useCallback(async () => {
    if (refreshInProgress.current) return;
    refreshInProgress.current = true;
    try {
      setLoading(true);
      const items = await fetchSavingsGoals();
      if (!isMounted.current) return;
      setGoals(items);
      setMessage(null);
    } catch {
      if (isMounted.current) setMessage('Could not read savings goals on this device.');
    } finally {
      if (isMounted.current) setLoading(false);
      refreshInProgress.current = false;
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    const initialRefresh = setTimeout(() => {
      if (isMounted.current) void loadGoals();
    }, 0);
    const interval = setInterval(() => {
      if (AppState.currentState === 'active') void loadGoals();
    }, 30_000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void loadGoals();
    });

    return () => {
      isMounted.current = false;
      clearTimeout(initialRefresh);
      clearInterval(interval);
      listener.remove();
    };
  }, [loadGoals]);

  const create = async () => {
    if (creating) return;
    if (form.targetDate && !validDate(form.targetDate))
      return setMessage('Choose a valid target date.');
    const targetAmount = Number(form.targetAmount);
    if (
      !form.name.trim() ||
      !Number.isFinite(targetAmount) ||
      targetAmount <= 0
    ) {
      return setMessage('Enter a valid goal name and positive target amount.');
    }

    try {
      setCreating(true);
      const goal = await createSavingsGoal({
        name: form.name.trim(),
        targetAmount,
        targetDate: form.targetDate || undefined,
        asset: form.asset,
        status: 'draft',
        network: 'testnet',
      });
      setGoals((items) => [goal, ...items]);
      setForm({ name: '', targetAmount: '', targetDate: '', asset: 'PHP' });
      setMessage(null);
    } catch {
      setMessage('Failed to create savings goal. Please retry.');
    } finally {
      setCreating(false);
    }
  };

  const removeGoal = async (id: string, name: string) => {
    if (!(await confirmAction('Delete savings goal?', `Are you sure you want to delete "${name}"?`))) return;
    try {
      await deleteSavingsGoal(id);
      setGoals((prev) => prev.filter((g) => g.id !== id));
    } catch {
      Alert.alert('Error', 'Failed to delete goal.');
    }
  };

  return (
    <FinancePage
      title="Savings"
      subtitle="Plan and track your savings goals"
    >
      <Pressable
        style={styles.primaryButton}
        onPress={() => setShowForm(!showForm)}
      >
        <Text style={styles.primaryButtonText}>
          {showForm ? 'Close goal form' : 'Create savings goal'}
        </Text>
      </Pressable>
      {showForm && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>New savings goal</Text>
          <TextInput
            accessibilityLabel="Goal name"
            style={localStyles.input}
            placeholder="Goal name"
            placeholderTextColor={colors.textSecondary}
            value={form.name}
            onChangeText={(name) => setForm({ ...form, name })}
          />
          <TextInput
            accessibilityLabel="Target amount in PHP"
            style={localStyles.input}
            keyboardType="decimal-pad"
            placeholder="Target amount (PHP)"
            placeholderTextColor={colors.textSecondary}
            value={form.targetAmount}
            onChangeText={(targetAmount) => setForm({ ...form, targetAmount })}
          />
          <DateField
            label="Target date (optional)"
            value={form.targetDate}
            onChange={(targetDate) => setForm({ ...form, targetDate })}
          />
          <Pressable
            disabled={creating}
            style={styles.primaryButton}
            onPress={create}
          >
            <Text style={styles.primaryButtonText}>
              {creating ? 'Creating…' : 'Create goal'}
            </Text>
          </Pressable>
        </View>
      )}
      {message ? <Text style={{ color: colors.danger }}>{message}</Text> : null}
      <View style={styles.card}>
        <View style={localStyles.headerRow}>
          <Text style={styles.cardTitle}>
            Savings goals
          </Text>
          <Pressable onPress={loadGoals} style={localStyles.refreshButton}>
            <Text style={localStyles.refreshText}>
              {loading ? 'Refreshing…' : '↻ Refresh'}
            </Text>
          </Pressable>
        </View>

        {goals.map((goal) => {
            const percent = Math.min(
              Math.round(
                ((goal.fundedAmount || 0) / Math.max(goal.targetAmount, 1)) *
                  100,
              ),
              100,
            );
            const formatGoalAmount = (amount: number) =>
              new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount);

            return (
              <View key={goal.id} style={localStyles.goalCard}>
                <View style={styles.rowTop}>
                  <View style={localStyles.goalTitleWrap}>
                    <Text style={styles.rowTitle}>{goal.name}</Text>
                    <View style={localStyles.badgeRow}>
                      <View style={localStyles.statusBadge}>
                        <Text style={localStyles.statusBadgeText}>
                          {goal.status.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => removeGoal(goal.id, goal.name)}
                    hitSlop={8}
                    style={localStyles.deleteButton}
                  >
                    <Text style={localStyles.deleteButtonText}>✕</Text>
                  </Pressable>
                </View>

                <View style={localStyles.amountRow}>
                  <Text style={localStyles.fundedText}>
                    {formatGoalAmount(goal.fundedAmount)} / {formatGoalAmount(goal.targetAmount)}
                  </Text>
                  <Text style={localStyles.percentText}>{percent}% funded</Text>
                </View>

                <View style={localStyles.progressTrack}>
                  <View
                    style={[localStyles.progressFill, { width: `${percent}%` }]}
                  />
                </View>

                <View style={localStyles.metaRow}>
                  <Text style={styles.rowMeta}>
                    {goal.targetDate ? `Target: ${displayDate(goal.targetDate)}` : 'No deadline'}
                  </Text>
                </View>
              </View>
            );
          })}

        {!goals.length && !loading ? (
          <View style={{ paddingVertical: 12 }}>
            <Text style={styles.emptyTitle}>No savings goals yet</Text>
            <Text style={styles.emptyText}>
              Create your first savings goal above to start tracking progress.
            </Text>
          </View>
        ) : null}
      </View>
    </FinancePage>
  );
}

const makeLocalStyles = (c: FinanceColors) => StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  refreshButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: c.border,
  },
  refreshText: {
    color: c.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  goalCard: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    gap: 6,
  },
  goalTitleWrap: {
    gap: 4,
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  statusBadge: {
    backgroundColor: c.accentSoft,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusBadgeText: {
    color: c.link,
    fontSize: 9,
    fontWeight: '700',
  },
  deleteButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.dangerSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: c.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fundedText: {
    color: c.text,
    fontSize: 13,
    fontWeight: '700',
  },
  percentText: {
    color: c.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: c.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: c.accent,
    borderRadius: 3,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  input: {
    backgroundColor: c.input,
    color: c.text,
    borderRadius: 9,
    padding: 12,
    borderWidth: 1,
    borderColor: c.border,
  },
});

export default function ScopedPage() { return <><SavingsScreen /></>; }
