const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
function source(file) {
  return ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}
function find(node, predicate) {
  if (predicate(node)) return node;
  return ts.forEachChild(node, child => find(child, predicate));
}
function findAll(node, predicate, acc = []) {
  if (predicate(node)) acc.push(node);
  ts.forEachChild(node, child => findAll(child, predicate, acc));
  return acc;
}
function text(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

test('appearance preference is persisted and defaults to dark', () => {
  const src = text('src/store/preferences-store.ts');
  assert.ok(src.includes("'save.appearance'"), 'appearance must be stored under save.appearance');
  assert.ok(src.includes('setAppearance'), 'store must expose setAppearance');
  assert.ok(/appearance:\s*'dark'/.test(src), 'default appearance must stay dark so existing users see no change');
  const file = source('src/store/preferences-store.ts');
  const load = find(file, node => ts.isPropertyAssignment(node) && node.name.getText(file) === 'load');
  assert.ok(load, 'preferences load() must exist');
  assert.ok(load.getText(file).includes('save.appearance'), 'load() must restore the saved appearance');
});

test('light and dark finance palettes expose identical semantic keys', () => {
  const file = source('src/constants/finance-theme.ts');
  const keysOf = (name) => {
    const decl = find(file, node => ts.isVariableDeclaration(node) && node.name.getText(file) === name);
    assert.ok(decl, `palette ${name} must exist`);
    const obj = decl.initializer;
    assert.ok(ts.isObjectLiteralExpression(obj), `${name} must be an object literal`);
    return obj.properties.map(p => p.name.getText(file)).sort();
  };
  const dark = keysOf('dark');
  const light = keysOf('light');
  assert.ok(dark.length > 10, 'palette must define semantic colors');
  assert.deepEqual(light, dark, 'light and dark palettes must share the same keys');
});

test('settings offers a System/Light/Dark appearance picker', () => {
  const src = text('src/app/settings.tsx');
  assert.ok(src.includes('Appearance'), 'settings must show an Appearance card');
  for (const label of ['System', 'Light', 'Dark']) {
    assert.ok(src.includes(label), `appearance picker must offer ${label}`);
  }
  assert.ok(src.includes('setAppearance'), 'picker must write the appearance preference');
});

test('transaction deletion uses the cross-platform confirm helper', () => {
  const detail = text('src/app/transaction-detail.tsx');
  assert.ok(detail.includes('confirmAction'), 'transaction detail must confirm via confirmAction');
  assert.ok(detail.includes('Delete transaction?'), 'delete confirmation prompt must be present');
  assert.ok(!detail.includes('Alert.alert'), 'transaction detail must not rely on the web-no-op Alert.alert');
  const settings = text('src/app/settings.tsx');
  assert.ok(settings.includes('confirmAction'), 'delete-all must confirm via confirmAction');
});

test('confirm helper works on web and native', () => {
  const file = source('src/lib/confirm.ts');
  const src = text('src/lib/confirm.ts');
  assert.ok(src.includes('window.confirm'), 'web must use window.confirm');
  assert.ok(src.includes('Alert.alert'), 'native must use Alert.alert');
  const webGuard = find(file, node => ts.isBinaryExpression(node) && node.getText(file).includes("Platform.OS === 'web'"));
  assert.ok(webGuard, 'helper must branch on Platform.OS web');
});

test('intro carousel is rendered in code, not from image assets', () => {
  const src = text('src/components/intro-carousel.tsx');
  assert.ok(!/require\(['"]@\/assets\/images\/intro/.test(src), 'intro must not load the removed PNG assets');
  assert.ok(src.includes('Get Started') && src.includes('Log in') && src.includes('Skip'), 'intro must code the carousel controls');
  assert.ok(!fs.existsSync(path.join(root, 'assets/images/intro')), 'intro PNG assets must not be bundled');
  const onboarding = text('src/app/onboarding.tsx');
  assert.ok(onboarding.includes('IntroCarousel'), 'onboarding must show the intro carousel before sign-in');
});
