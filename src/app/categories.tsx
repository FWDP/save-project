import { Text, TextInput } from '@/components/accessible-text';
import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native';

import { FinancePage } from '@/components/layout/finance-page';
import { useFinanceColors, useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { confirmAction } from '@/lib/confirm';
import {
  createCategory,
  deleteCategory,
  type ApiCategory,
  updateCategory,
} from '@/lib/api';
import { useFinanceStore } from '@/store/finance-store';

const COLORS = [
  '#4FA3F7',
  '#8C7CF0',
  '#F06C9B',
  '#F2A33A',
  '#F2B531',
  '#34D399',
  '#2EC4D6',
  '#9FB0C8',
];

function CategoriesScreen() {
  const colors = useFinanceColors();
  const styles = useThemedStyles(makeStyles);
  const { categories, setCategories } = useFinanceStore();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<ApiCategory | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [color, setColor] = useState(COLORS[0]);
  const [message, setMessage] = useState<string | null>(null);
  const filtered = useMemo(
    () =>
      categories
        .filter((item) =>
          item.name.toLowerCase().includes(search.trim().toLowerCase()),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categories, search],
  );

  const launch = (category?: ApiCategory) => {
    setEditing(category ?? null);
    setName(category?.name ?? '');
    setType(category?.type ?? 'expense');
    setColor(category?.color ?? COLORS[0]);
    setMessage(null);
    setOpen(true);
  };
  const save = async () => {
    if (!name.trim()) {
      setMessage('Enter a category name.');
      return;
    }
    try {
      const saved = editing && !editing.builtIn
        ? await updateCategory(editing.id, { name: name.trim(), type, color })
        : editing
          ? await createCategory({ name: name.trim(), type, color, replacesBuiltInId: editing.id })
        : await createCategory({ name: name.trim(), type, color });
      const next = editing && !editing.builtIn
        ? categories.map((item) => (item.id === saved.id ? saved : item))
        : editing
          ? categories.map((item) => (item.id === editing.id ? { ...saved, replacesBuiltInId: editing.id } : item))
          : [...categories, saved];
      setCategories(next);
      setOpen(false);
    } catch {
      setMessage('Could not save categories on this device.');
    }
  };
  const remove = async (category: ApiCategory) => {
    if (!(await confirmAction('Delete category?', `Transactions using “${category.name}” will keep their existing label.`))) return;
    try {
      await deleteCategory(category.id);
      setCategories(categories.filter((item) => item.id !== category.id));
    } catch {
      Alert.alert('Could not delete category', 'Could not save categories on this device.');
    }
  };

  return (
    <FinancePage
      title="Categories"
      subtitle="Manage your expense and income categories"
    >
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>Categories</Text>
          <Text style={styles.subtitle}>
            {categories.length} live categories
          </Text>
        </View>
        <Pressable style={styles.addTop} onPress={() => launch()}>
          <Text style={styles.addTopText}>＋ Add Category</Text>
        </Pressable>
      </View>
      <TextInput
        style={styles.search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search categories…"
        placeholderTextColor={colors.placeholder}
      />
      <View style={styles.list}>
        {filtered.map((item) => (
          <View key={item.id} style={styles.row}>
            <View style={[styles.icon, { backgroundColor: `${item.color}22` }]}>
              <View style={[styles.iconDot, { backgroundColor: item.color }]} />
            </View>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{item.name}</Text>
              <Text style={styles.rowMeta}>
                {item.type === 'expense'
                  ? 'Expense category'
                  : 'Income category'}
              </Text>
            </View>
            <Pressable
              accessibilityLabel={`Edit ${item.name}`}
              style={styles.action}
              onPress={() => launch(item)}
            >
              <Text style={styles.edit}>✎</Text>
            </Pressable>
            {!item.builtIn && <Pressable
              accessibilityLabel={`Delete ${item.name}`}
              style={styles.action}
              onPress={() => remove(item)}
            >
              <Text style={styles.delete}>×</Text>
            </Pressable>}
          </View>
        ))}
        {!filtered.length ? (
          <Text style={styles.empty}>No matching categories.</Text>
        ) : null}
      </View>
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {editing ? 'Edit Category' : 'Add Category'}
              </Text>
              <Pressable onPress={() => setOpen(false)}>
                <Text style={styles.close}>Close</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Category name"
              placeholderTextColor={colors.placeholder}
            />
            <View style={styles.typeRow}>
              {(['expense', 'income'] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setType(value)}
                  style={[
                    styles.typeButton,
                    type === value && styles.typeActive,
                  ]}
                >
                  <Text style={styles.typeText}>
                    {value === 'expense' ? 'Expense' : 'Income'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.colorLabel}>Color</Text>
            <View style={styles.colors}>
              {COLORS.map((value) => (
                <Pressable
                  key={value}
                  accessibilityLabel={`Use color ${value}`}
                  onPress={() => setColor(value)}
                  style={[
                    styles.color,
                    { backgroundColor: value },
                    color === value && styles.colorActive,
                  ]}
                />
              ))}
            </View>
            {message ? <Text style={styles.error}>{message}</Text> : null}
            <Pressable style={styles.saveButton} onPress={save}>
              <Text style={styles.saveText}>
                {editing ? 'Save Changes' : 'Add Category'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </FinancePage>
  );
}

const makeStyles = (c: FinanceColors) => StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { color: c.text, fontWeight: '800', fontSize: 15 },
  subtitle: { color: c.textMuted, fontSize: 9, marginTop: 3 },
  addTop: {
    backgroundColor: c.accent,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addTopText: { color: c.accentText, fontSize: 10, fontWeight: '800' },
  search: {
    backgroundColor: c.input,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    padding: 11,
    color: c.text,
  },
  list: {
    backgroundColor: c.background,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 9,
    overflow: 'hidden',
  },
  row: {
    minHeight: 55,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  icon: {
    width: 31,
    height: 31,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDot: { width: 10, height: 10, borderRadius: 5 },
  rowText: { flex: 1, paddingHorizontal: 10 },
  rowTitle: { color: c.text, fontSize: 11, fontWeight: '700' },
  rowMeta: { color: c.textMuted, fontSize: 8, marginTop: 3 },
  action: {
    width: 30,
    height: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  edit: { color: c.textMuted, fontSize: 15 },
  delete: { color: c.danger, fontSize: 18 },
  empty: { color: c.textMuted, textAlign: 'center', padding: 24 },
  fab: {
    position: 'absolute',
    right: 12,
    bottom: 18,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: c.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
  fabText: { color: c.accentText, fontSize: 28 },
  backdrop: {
    flex: 1,
    backgroundColor: c.scrim,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: c.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    paddingBottom: 34,
    gap: 13,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { color: c.text, fontSize: 18, fontWeight: '800' },
  close: { color: c.link, fontWeight: '700' },
  input: {
    backgroundColor: c.input,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 9,
    padding: 13,
    color: c.text,
  },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeButton: {
    flex: 1,
    backgroundColor: c.surfaceRaised,
    padding: 12,
    borderRadius: 9,
    alignItems: 'center',
  },
  typeActive: { backgroundColor: c.selectedSurface },
  typeText: { color: c.text, fontWeight: '700' },
  colorLabel: { color: c.textSecondary, fontSize: 11 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  color: { width: 29, height: 29, borderRadius: 15 },
  colorActive: { borderWidth: 3, borderColor: c.text },
  error: { color: c.danger, fontSize: 11 },
  saveButton: {
    backgroundColor: c.accent,
    padding: 13,
    alignItems: 'center',
    borderRadius: 9,
  },
  saveText: { color: c.accentText, fontWeight: '800' },
});

export default function ScopedPage() { return <><CategoriesScreen /></>; }
