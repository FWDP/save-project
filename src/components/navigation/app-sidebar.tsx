import { Text } from '@/components/accessible-text';
import { SaveLogo } from '@/components/save-logo';
import { useThemedStyles, type FinanceColors } from '@/constants/finance-theme';
import { type Href, usePathname, useRouter } from 'expo-router';
import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

type AppSidebarProps = {
  visible: boolean;
  onClose: () => void;
};

const menuItems: { label: string; href: Href; icon: string }[] = [
  { label: 'Dashboard', href: '/', icon: '⌘' },
  { label: 'Transactions', href: '/expenses', icon: '▧' },
  { label: 'Budgets', href: '/budgets', icon: '◔' },
  { label: 'Savings', href: '/savings', icon: '◈' },
  { label: 'Categories', href: '/categories', icon: '◇' },
  { label: 'Reports', href: '/reports', icon: '↗' },
  { label: 'Settings', href: '/settings', icon: '⚙' },
];

export function AppSidebar({ visible, onClose }: AppSidebarProps) {
  const styles = useThemedStyles(makeStyles);
  const pathname = usePathname();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.78, 360);

  const navigate = (href: Href) => {
    onClose();
    router.push(href);
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.modalRoot}>
        <Pressable accessibilityLabel="Close navigation" style={styles.scrim} onPress={onClose} />
        <View style={[styles.drawer, { width: drawerWidth }]}>
          <View style={styles.brandRow}>
            <SaveLogo />
            <Text style={styles.brandTitle}>SAVE</Text>
            <Pressable accessibilityLabel="Close navigation" style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <View style={styles.divider} />
          <View style={styles.menu}>
            {menuItems.map((item) => {
              const selected = item.href === '/' ? pathname === '/' : pathname === item.href;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  key={item.label}
                  onPress={() => navigate(item.href)}
                  style={({ pressed }) => [
                    styles.menuItem,
                    selected && styles.menuItemSelected,
                    pressed && styles.menuItemPressed,
                  ]}>
                  <Text style={[styles.menuIcon, selected && styles.menuTextSelected]}>{item.icon}</Text>
                  <Text style={[styles.menuText, selected && styles.menuTextSelected]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: FinanceColors) => StyleSheet.create({
  modalRoot: { flex: 1, flexDirection: 'row' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: c.scrim },
  drawer: { height: '100%', backgroundColor: c.surface, borderRightWidth: 1, borderRightColor: c.border, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 8, height: 0 }, elevation: 20 },
  brandRow: { minHeight: 112, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 17, paddingTop: 22 },
  brandTitle: { color: c.text, fontSize: 18, fontWeight: '800', marginLeft: 13, flex: 1 },
  closeButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: c.textMuted, fontSize: 34, fontWeight: '300', lineHeight: 36 },
  divider: { height: 1, backgroundColor: c.border },
  menu: { paddingHorizontal: 10, paddingTop: 21, gap: 5 },
  menuItem: { height: 52, borderRadius: 10, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 },
  menuItemSelected: { backgroundColor: c.accent },
  menuItemPressed: { opacity: 0.78 },
  menuIcon: { width: 38, color: c.textMuted, fontSize: 23, fontWeight: '600' },
  menuText: { color: c.textMuted, fontSize: 17, fontWeight: '700' },
  menuTextSelected: { color: c.accentText },
});
