import { Text } from '@/components/accessible-text';
import { useRefreshFinance } from '@/components/providers/finance-data-provider';
import { useFinanceColors } from '@/constants/finance-theme';
import { confirmAction } from '@/lib/confirm';
import { getDatabaseSyncSettings, setDatabaseSyncEnabled, syncLocalFinances } from '@/lib/local-finance';
import { FinanceSyncConflict, type ConflictChoice, type SyncSettings } from '../../shared/finance-sync';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';

export function DatabaseSyncSettings() {
  const colors = useFinanceColors();
  const [settings, setSettings] = useState<SyncSettings>({ enabled: false });
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [conflict, setConflict] = useState(false);
  const mounted = useRef(false);
  const working = useRef(false);
  const refresh = useRefreshFinance();
  useEffect(() => {
    mounted.current = true;
    void getDatabaseSyncSettings().then(value => { if (mounted.current) { setSettings(value); setReady(true); } }).catch(() => { if (mounted.current) setMessage('Could not read sync settings.'); });
    return () => { mounted.current = false; };
  }, []);
  const run = async (enabled: boolean, choice?: ConflictChoice) => {
    if (working.current) return;
    working.current = true;
    setBusy(true); setMessage(''); setConflict(false);
    try {
      const preference = await setDatabaseSyncEnabled(enabled);
      if (mounted.current) setSettings(preference);
      if (enabled) {
        const result = await syncLocalFinances(choice);
        await refresh();
        if (mounted.current) { setSettings(result); setMessage('Uploaded and downloaded financial records. Receipt photos stayed on this device.'); }
      } else if (mounted.current) setMessage('Sync is off on this device. Existing database copies remain stored.');
    } catch (error) {
      if (mounted.current) {
        setConflict(error instanceof FinanceSyncConflict);
        setMessage(error instanceof Error ? error.message : 'Sync failed. Your local records are still saved.');
      }
    } finally {
      working.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const toggle = async (enabled: boolean) => {
    if (!enabled) { void run(false); return; }
    if (!(await confirmAction('Enable database sync?', 'Transactions, budgets, categories and savings goals will be uploaded to your account database and downloaded to this device. Photos stay local. After enabling, use Sync now to exchange later changes. Turning this off will not delete existing database copies.', 'Enable and sync', false))) return;
    void run(true);
  };
  return <View style={{ padding: 16, gap: 12, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 12 }}>
    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 18 }}>Optional database sync</Text>
    <Text style={{ color: colors.textSecondary }}>Off by default. When enabled, Sync now uploads and downloads transactions, budgets, categories and savings goals. Receipt photos stay on this device. Changes remain local until you sync.</Text>
    <Switch accessibilityLabel="Enable database sync" value={settings.enabled} disabled={!ready || busy} onValueChange={toggle} />
    {settings.enabled && <Pressable accessibilityRole="button" disabled={busy || !ready} onPress={() => { void run(true); }}><Text style={{ color: colors.link }}>{busy ? 'Syncing…' : 'Sync now'}</Text></Pressable>}
    {settings.lastSyncedAt && <Text style={{ color: colors.textSecondary }}>Last successful sync: {new Date(settings.lastSyncedAt).toLocaleString()}</Text>}
    {message ? <Text accessibilityLiveRegion="polite" style={{ color: colors.warningText }}>{message}</Text> : null}
    {conflict && <><Text style={{ color: colors.textSecondary }}>Choose which side to keep for conflicting edits or deletions. Other records will be merged.</Text>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => { void run(true, 'device'); }}><Text style={{ color: colors.link }}>Keep device versions for conflicts</Text></Pressable>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => { void run(true, 'database'); }}><Text style={{ color: colors.link }}>Keep database versions for conflicts</Text></Pressable></>}
  </View>;
}
