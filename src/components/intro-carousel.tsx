import { financePalettes } from '@/constants/finance-theme';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { Text } from '@/components/accessible-text';

const C = financePalettes.dark;

const budgets = [
  { name: 'Food', spent: '₱4,500', limit: '₱6,000', percent: 75, color: C.cyan },
  { name: 'Transport', spent: '₱1,200', limit: '₱2,000', percent: 60, color: C.purple },
  { name: 'Utilities', spent: '₱1,000', limit: '₱1,500', percent: 67, color: C.orange },
  { name: 'Shopping', spent: '₱800', limit: '₱1,500', percent: 53, color: C.pink },
];

const chart = [
  { month: 'Jul', income: 62, expense: 44 },
  { month: 'Aug', income: 66, expense: 48 },
  { month: 'Sep', income: 60, expense: 36 },
  { month: 'Oct', income: 78, expense: 46 },
  { month: 'Nov', income: 84, expense: 40 },
];

const merchants = [
  { name: 'Gas station', amount: '₱1,200' },
  { name: 'Coffee shop', amount: '₱550' },
  { name: 'Grocery', amount: '₱350' },
];

const audience = [
  { icon: '⌂', title: 'Families', body: 'Household budgets and savings goals' },
  { icon: '💻', title: 'Freelancers', body: 'Multiple incomes and easier tax prep' },
  { icon: '💼', title: 'Employees & pros', body: 'Paychecks, benefits and one dashboard' },
  { icon: '🏪', title: 'MSMEs', body: 'Organized expenses, simpler books' },
];

function GoldIcon({ glyph, size = 56 }: { glyph: string; size?: number }) {
  return (
    <View style={[styles.goldIcon, { width: size, height: size, borderRadius: size * 0.28 }]}>
      <Text style={{ fontSize: size * 0.5, color: C.accentText }}>{glyph}</Text>
    </View>
  );
}

function Header({ action, onAction }: { action: string; onAction: () => void }) {
  return (
    <View style={styles.header}>
      <Text style={styles.brand}>S.A.V.E.</Text>
      <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12}>
        <Text style={styles.headerAction}>{action}</Text>
      </Pressable>
    </View>
  );
}

function Dots({ active, center }: { active: number; center?: boolean }) {
  return (
    <View style={[styles.dots, center && { justifyContent: 'center' }]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <View key={i} style={[styles.dot, i === active ? styles.dotActive : styles.dotInactive]} />
      ))}
    </View>
  );
}

function Copy({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  return (
    <View style={styles.copy}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

function Pill({ glyph, label, style }: { glyph: string; label: string; style?: object }) {
  return (
    <View style={[styles.pill, style]}>
      <Text style={{ color: C.accent, fontSize: 14 }}>{glyph}</Text>
      <Text style={styles.pillText}>{label}</Text>
    </View>
  );
}

function SlideAssistant() {
  return (
    <View style={styles.illustration}>
      <View style={styles.ringOuter}>
        <View style={styles.ringMid}>
          <View style={styles.ringInner}>
            <GoldIcon glyph="👛" size={120} />
          </View>
        </View>
      </View>
      <Pill glyph="✦" label="AI-powered" style={{ position: 'absolute', top: 8, left: 0 }} />
      <Pill glyph="✓" label="Less manual encoding" style={{ position: 'absolute', bottom: 8, right: 0 }} />
    </View>
  );
}

function SlideCapture() {
  return (
    <View style={styles.illustration}>
      <View style={{ position: 'absolute', top: 0, left: 8 }}>
        <GoldIcon glyph="📷" size={56} />
      </View>
      <View style={styles.scanner}>
        <View style={[styles.corner, { top: 12, left: 12, borderTopWidth: 3, borderLeftWidth: 3 }]} />
        <View style={[styles.corner, { top: 12, right: 12, borderTopWidth: 3, borderRightWidth: 3 }]} />
        <View style={[styles.corner, { bottom: 12, left: 12, borderBottomWidth: 3, borderLeftWidth: 3 }]} />
        <View style={[styles.corner, { bottom: 12, right: 12, borderBottomWidth: 3, borderRightWidth: 3 }]} />
        <View style={styles.receipt}>
          <Text style={styles.receiptTitle}>OFFICIAL RECEIPT</Text>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.receiptLine} />
          ))}
          <Text style={styles.receiptTotal}>TOTAL {'\u00A0'} ₱1,250</Text>
        </View>
      </View>
      <View style={styles.extractCard}>
        <Text style={styles.extractHead}>✦ AI EXTRACTED</Text>
        {[
          ['Merchant', 'Supermarket'],
          ['Date', 'Nov 15, 2026'],
          ['Category', 'Groceries'],
          ['Amount', '₱1,250.00'],
        ].map(([label, value]) => (
          <View key={label} style={{ marginTop: 8 }}>
            <Text style={styles.extractLabel}>{label}</Text>
            <Text style={styles.extractValue}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function SlideBudgets() {
  return (
    <View style={styles.illustration}>
      <View style={styles.panel}>
        <View style={styles.panelHead}>
          <Text style={styles.panelTitle}>Monthly budget</Text>
          <View style={styles.liveBadge}><Text style={styles.liveText}>Live</Text></View>
        </View>
        {budgets.map((b) => (
          <View key={b.name} style={{ marginTop: 12 }}>
            <View style={styles.budgetRow}>
              <Text style={styles.budgetName}>{b.name}</Text>
              <Text style={styles.budgetAmount}>{b.spent} / {b.limit}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${b.percent}%`, backgroundColor: b.color }]} />
            </View>
          </View>
        ))}
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>This month</Text>
            <Text style={styles.statValue}>₱7,500</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Year to date</Text>
            <Text style={styles.statValue}>₱82,140</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function SlideReports() {
  return (
    <View style={styles.illustration}>
      <View style={styles.panel}>
        <View style={styles.panelHead}>
          <Text style={styles.panelTitle}>Income vs. expenses</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={styles.legend}><View style={[styles.legendDot, { backgroundColor: C.accent }]} /><Text style={styles.legendText}>Income</Text></View>
            <View style={styles.legend}><View style={[styles.legendDot, { backgroundColor: C.blue }]} /><Text style={styles.legendText}>Expenses</Text></View>
          </View>
        </View>
        <View style={styles.chart}>
          {chart.map((m) => (
            <View key={m.month} style={styles.chartGroup}>
              <View style={styles.bars}>
                <View style={[styles.bar, { height: m.income, backgroundColor: C.accent }]} />
                <View style={[styles.bar, { height: m.expense, backgroundColor: C.blue }]} />
              </View>
              <Text style={styles.chartLabel}>{m.month}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.reportRow}>
        <View style={[styles.panel, { flex: 1 }]}>
          <Text style={styles.panelTitle}>Top merchants</Text>
          {merchants.map((m) => (
            <View key={m.name} style={styles.merchantRow}>
              <Text style={styles.merchantName}>{m.name}</Text>
              <Text style={styles.merchantAmount}>{m.amount}</Text>
            </View>
          ))}
        </View>
        <View style={styles.pdfCard}>
          <GoldIcon glyph="📄" size={44} />
          <Text style={styles.pdfTitle}>Balance Sheet.pdf</Text>
          <Text style={styles.pdfMeta}>Ready to export</Text>
        </View>
      </View>
    </View>
  );
}

function SlideAudience() {
  return (
    <View style={styles.illustration}>
      <View style={styles.grid}>
        {audience.map((a) => (
          <View key={a.title} style={styles.gridCard}>
            <GoldIcon glyph={a.icon} size={48} />
            <Text style={styles.gridTitle}>{a.title}</Text>
            <Text style={styles.gridBody}>{a.body}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const slides = [
  { eyebrow: 'SMART AI VALUE ENGINE', title: 'Meet your AI-powered finance assistant', body: 'Track income, expenses and budgets without the spreadsheets. S.A.V.E. does the bookkeeping so you can do the living.', Illustration: SlideAssistant },
  { eyebrow: 'AI DATA CAPTURE', title: 'Snap. Upload. Done.', body: 'Take a photo of receipts, payslips or payment vouchers. AI reads the date, merchant, amount and details, then files it for you.', Illustration: SlideCapture },
  { eyebrow: 'SMART BUDGETS', title: 'Stay on top of every peso', body: 'Set your own color-coded categories and budgets. S.A.V.E. updates them in real time, with monthly and year-to-date comparisons.', Illustration: SlideBudgets },
  { eyebrow: 'INSIGHTS & REPORTS', title: 'Know where your money goes', body: 'See spending and income trends, top merchants and category rankings, then export ready-made PDF reports in a tap.', Illustration: SlideReports },
  { eyebrow: 'MADE FOR HOW YOU LIVE', title: 'Less bookkeeping. More living.', body: 'Your records stay in your control while AI handles the busywork. Build better money habits, starting today.', Illustration: SlideAudience },
];

export function IntroCarousel({ onFinish }: { onFinish: (mode: 'signin' | 'signup') => void }) {
  const { width, height } = useWindowDimensions();
  const scroll = useRef<ScrollView>(null);
  const goTo = (page: number) => scroll.current?.scrollTo({ x: page * width, animated: true });

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
      >
        {slides.map((slide, i) => (
          <View key={i} style={[styles.page, { width, height }]}>
            <Header action={i === slides.length - 1 ? 'Back to start' : 'Skip'} onAction={() => (i === slides.length - 1 ? goTo(0) : onFinish('signin'))} />
            <View style={styles.illustrationWrap}>
              <slide.Illustration />
            </View>
            <Copy eyebrow={slide.eyebrow} title={slide.title} body={slide.body} />
            {i === slides.length - 1 ? (
              <View style={styles.footerCol}>
                <Dots active={i} center />
                <Pressable accessibilityRole="button" style={styles.cta} onPress={() => onFinish('signup')}>
                  <Text style={styles.ctaText}>Get Started</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => onFinish('signin')} style={{ alignItems: 'center', paddingVertical: 6 }}>
                  <Text style={styles.loginLine}>Already have an account? <Text style={{ color: C.accent, fontWeight: '700' }}>Log in</Text></Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.footerRow}>
                <Dots active={i} />
                <Pressable accessibilityRole="button" style={styles.next} onPress={() => goTo(i + 1)}>
                  <Text style={styles.nextText}>Next →</Text>
                </Pressable>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },
  page: { flex: 1, backgroundColor: C.background, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  brand: { color: C.accent, fontSize: 22, fontWeight: '800', letterSpacing: 1 },
  headerAction: { color: C.textSecondary, fontSize: 16, fontWeight: '600' },
  illustrationWrap: { flex: 1, justifyContent: 'center' },
  illustration: { alignItems: 'center', justifyContent: 'center' },
  copy: { alignItems: 'center', marginTop: 12 },
  eyebrow: { color: C.accent, fontSize: 13, fontWeight: '800', letterSpacing: 2, marginBottom: 10 },
  title: { color: C.text, fontSize: 30, fontWeight: '800', textAlign: 'center', lineHeight: 36 },
  body: { color: C.textSecondary, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 12 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 },
  footerCol: { marginTop: 16, gap: 14 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  dotActive: { width: 24, backgroundColor: C.accent },
  dotInactive: { width: 8, backgroundColor: C.borderStrong },
  next: { backgroundColor: C.accent, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 16 },
  nextText: { color: C.accentText, fontSize: 17, fontWeight: '800' },
  cta: { backgroundColor: C.accent, borderRadius: 999, paddingVertical: 18, alignItems: 'center' },
  ctaText: { color: C.accentText, fontSize: 18, fontWeight: '800' },
  loginLine: { color: C.textSecondary, fontSize: 15 },
  goldIcon: { backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  pillText: { color: C.background, fontSize: 14, fontWeight: '700' },
  ringOuter: { width: 260, height: 260, borderRadius: 130, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  ringMid: { width: 200, height: 200, borderRadius: 100, backgroundColor: C.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  ringInner: { width: 150, height: 150, borderRadius: 75, backgroundColor: C.border, alignItems: 'center', justifyContent: 'center' },
  scanner: { width: 200, height: 250, borderRadius: 20, backgroundColor: C.surface, borderWidth: 1, borderColor: C.borderStrong, alignItems: 'center', justifyContent: 'center', marginLeft: -40 },
  corner: { position: 'absolute', width: 26, height: 26, borderColor: C.accent },
  receipt: { width: 150, backgroundColor: '#FFFFFF', borderRadius: 6, padding: 12, transform: [{ rotate: '-6deg' }] },
  receiptTitle: { color: C.background, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  receiptLine: { height: 5, borderRadius: 3, backgroundColor: '#D5DDEA', marginTop: 7 },
  receiptTotal: { color: C.background, fontSize: 11, fontWeight: '800', marginTop: 12 },
  extractCard: { position: 'absolute', right: 0, top: 70, width: 180, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  extractHead: { color: C.warning, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  extractLabel: { color: C.textMuted, fontSize: 11 },
  extractValue: { color: C.background, fontSize: 15, fontWeight: '800' },
  panel: { width: '100%', backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.borderStrong, padding: 18 },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  panelTitle: { color: C.text, fontSize: 17, fontWeight: '800' },
  liveBadge: { backgroundColor: C.accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  liveText: { color: C.accentText, fontSize: 13, fontWeight: '800' },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  budgetName: { color: C.text, fontSize: 15, fontWeight: '700' },
  budgetAmount: { color: C.textSecondary, fontSize: 14 },
  track: { height: 8, borderRadius: 4, backgroundColor: C.border, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  statRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
  statCard: { flex: 1, backgroundColor: C.background, borderRadius: 12, padding: 14 },
  statLabel: { color: C.textSecondary, fontSize: 13 },
  statValue: { color: C.text, fontSize: 20, fontWeight: '800', marginTop: 4 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  legendText: { color: C.textSecondary, fontSize: 12 },
  chart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 18, height: 110 },
  chartGroup: { alignItems: 'center', flex: 1 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 90 },
  bar: { width: 12, borderRadius: 4 },
  chartLabel: { color: C.textMuted, fontSize: 12, marginTop: 8 },
  reportRow: { flexDirection: 'row', gap: 12, marginTop: 12, width: '100%' },
  merchantRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  merchantName: { color: C.textSecondary, fontSize: 14 },
  merchantAmount: { color: C.text, fontSize: 14, fontWeight: '800' },
  pdfCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18, justifyContent: 'center' },
  pdfTitle: { color: C.background, fontSize: 16, fontWeight: '800', marginTop: 12 },
  pdfMeta: { color: C.textMuted, fontSize: 13, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, width: '100%' },
  gridCard: { width: '47%', flexGrow: 1, backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.borderStrong, padding: 16 },
  gridTitle: { color: C.text, fontSize: 17, fontWeight: '800', marginTop: 12 },
  gridBody: { color: C.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 6 },
});
