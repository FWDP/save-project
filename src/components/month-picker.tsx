import { Text } from '@/components/accessible-text';
import { Pressable, StyleSheet, View } from 'react-native';
import { useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { shiftMonth } from '@/lib/finance';
import { useFinanceStore } from '@/store/finance-store';

export function MonthPicker() {
  const styles = useThemedStyles(makeStyles);
  const { selectedMonth, setSelectedMonth } = useFinanceStore();
  const label = new Date(`${selectedMonth}-15T12:00:00`).toLocaleDateString(
    'en-PH',
    { month: 'long', year: 'numeric' },
  );
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        style={styles.button}
        onPress={() => setSelectedMonth(shiftMonth(selectedMonth, -1))}
      >
        <Text style={styles.arrow}>‹</Text>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={styles.label}>
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        style={styles.button}
        onPress={() => setSelectedMonth(shiftMonth(selectedMonth, 1))}
      >
        <Text style={styles.arrow}>›</Text>
      </Pressable>
    </View>
  );
}
const makeStyles = (c: FinanceColors) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.surfaceRaised,
    borderRadius: 12,
  },
  button: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { color: c.link, fontSize: 28 },
  label: { color: c.text, fontSize: 16, fontWeight: '700' },
});
