import { Text } from '@/components/accessible-text';
import { View } from 'react-native';
import { FinancePage, useFinancePageStyles } from '@/components/layout/finance-page';

export function SavingsPaused() {
  const styles = useFinancePageStyles();
  return (
    <FinancePage title="Savings" subtitle="Savings integration is temporarily paused">
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Savings vaults are paused</Text>
        <Text style={styles.rowMeta}>
          Wallet connections and Testnet savings goals are currently unavailable.
          Your existing goals have been preserved.
        </Text>
      </View>
    </FinancePage>
  );
}
