import { addLocal, updateLocal, deleteLocal, localRecords } from './local-finance';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { accessToken } from './auth';

export type ApiTransaction = {
  revision?: number;
  clientMutationId?: string;
  syncState?: 'pending';
  id: string;
  userId: string;
  type: 'expense' | 'income';
  amount: number;
  category: string;
  description: string;
  date: string;
  status?: 'pending' | 'approved' | 'rejected';
  merchant?: string;
  tags?: string[];
  recurring?: boolean;
  receiptUri?: string;
  customFields?: Record<string, string>;
};

export type ApiBudget = {
  id: string;
  userId: string;
  category: string;
  limit: number;
  spent: number;
  period: 'monthly' | 'weekly';
};

export type ApiCategory = {
  id: string;
  name: string;
  type: 'expense' | 'income';
  color: string;
  parentCategory?: string;
  subcategory?: string;
  builtIn?: boolean;
  replacesBuiltInId?: string;
};

export type ApiSavingsGoalStatus =
  'draft' | 'pending' | 'active' | 'completed' | 'withdrawn' | 'cancelled';

export type ApiSavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  fundedAmount: number;
  targetDate?: string;
  asset: string;
  status: ApiSavingsGoalStatus;
  network?: string;
  ownerAddress?: string;
  contractId?: string;
  vaultGoalId?: string;
  transactionHash?: string;
};

export type StellarNetworkStatus = {
  network: 'testnet';
  passphrase: string;
  protocolVersion: number;
  latestLedger: number;
  horizonUrl: string;
  rpcUrl: string;
  vaultContractId: string | null;
  xlmSacId: string;
  sep7: {
    callbackEnabled: boolean;
    requestSigningEnabled: boolean;
    requestSigningPublicKey: string | null;
    originDomain: string | null;
  };
};

export type StellarPortfolio = {
  address: string;
  sequence: string;
  balances: {
    asset: string;
    issuer?: string;
    balance: string;
    assetType: string;
  }[];
  subentryCount: number;
  lastModifiedLedger: number;
  explorerUrl: string;
  linked?: boolean;
  signingMode?: 'external-wallet';
  secretsStored?: false;
};

export type StellarSigningRequest = {
  idempotencyKey: string;
  kind: 'classic' | 'soroban';
  action: string;
  unsignedXdr: string;
  status: 'prepared' | 'submitted' | 'pending' | 'success' | 'failed';
  createdAt: string;
  network: 'testnet';
  networkPassphrase: string;
  signingUrl: string;
  fee?: string;
  savingsGoalId?: string;
  goalId?: string;
  hash: string;
  source: string;
  error?: string;
  callbackUrl: string | null;
  explorerUrl: string;
};

export type StellarTransactionSubmission = {
  kind: 'classic' | 'soroban';
  status: 'submitted' | 'pending' | 'success';
  hash: string;
  ledger?: number;
  latestLedger?: number;
  explorerUrl: string;
};

export type StellarVaultGoal = {
  id: string;
  owner: string;
  asset: string;
  targetAmount: string;
  targetDate: string | null;
  balance: string;
  status: 'Active' | 'Completed' | 'Cancelled' | string;
};

export type StellarVaultEvent = {
  id: string;
  ledger: number;
  ledgerClosedAt?: string;
  txHash: string;
  contractId: string;
  type: string;
  goalId: string | null;
  topics: unknown[];
  value: unknown;
  successful: boolean;
  explorerUrl: string;
};

export type StellarVaultGoalsResponse = {
  owner: string;
  goals: StellarVaultGoal[];
  events: StellarVaultEvent[];
  ledgerVerified: boolean;
  contractId: string;
};

// __DEV__ is injected by React Native; treat an undefined value (e.g. unit-test
// transpilation) as development so harnesses keep the local HTTP fallbacks.
const isDevBuild = typeof __DEV__ === 'undefined' || __DEV__;

function isPrivateHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '10.0.2.2' ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(hostname)
  );
}

function secureApiUrl(url: string): string {
  if (isDevBuild) return url;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('EXPO_PUBLIC_API_URL is not a valid URL.');
  }
  if (parsed.protocol !== 'https:' && !isPrivateHost(parsed.hostname)) {
    throw new Error(
      'Production API endpoint must use HTTPS. Set EXPO_PUBLIC_API_URL to an https:// URL.',
    );
  }
  return url;
}

export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) {
    return secureApiUrl(configured);
  }

  // Plaintext LAN/emulator fallbacks are development-only. A production build
  // must point at a configured HTTPS endpoint rather than silently use HTTP.
  if (!isDevBuild) {
    throw new Error(
      'EXPO_PUBLIC_API_URL is not configured. Set an HTTPS API endpoint for production builds.',
    );
  }

  if (Platform.OS === 'web') {
    return 'http://localhost:3000';
  }

  // Detect Expo bundler host (works seamlessly for Expo Go on physical phones & dev builds)
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:3000`;
    }
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }

  return 'http://localhost:3000';
}

async function apiFetch(url: string, options?: RequestInit, timeoutMs = 30_000, fetcher: typeof fetch = fetch) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetcher(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchTransactions(): Promise<ApiTransaction[]> { return localRecords('transactions'); }
export async function fetchBudgets(): Promise<ApiBudget[]> { return localRecords('budgets'); }
export async function fetchCategories(): Promise<ApiCategory[]> { return localRecords('categories'); }

async function apiError(response: Response, path: string) {
  let detail = '';
  try {
    const body = (await response.json()) as {
      message?: string | string[];
      error?: string;
    };
    detail = Array.isArray(body.message)
      ? body.message.join(', ')
      : (body.message ?? body.error ?? '');
  } catch {
    // Some upstream/proxy failures do not return JSON.
  }
  return new Error(
    `SAVE API request failed: ${path} (HTTP ${response.status})${detail ? ` — ${detail}` : ''}`,
  );
}

async function postJson<T>(path: string, payload: unknown, expectedOwner?: string): Promise<T> {
  if (path.startsWith('/stellar')) throw new Error('Blockchain operations are disabled while financial data stays on this device.');
  const url = `${getApiBaseUrl()}${path}`;
  const response = await apiFetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await accessToken(expectedOwner)}`,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw await apiError(response, path);
  return response.json() as Promise<T>;
}

export function createBudget(
  payload: Omit<ApiBudget, 'id' | 'spent'> & { spent?: number },
) {
  return addLocal('budgets', { ...payload, spent: payload.spent ?? 0 });
}

export function createCategory(payload: Omit<ApiCategory, 'id'>) {
  return addLocal('categories', payload);
}

export function updateCategory(
  id: string,
  payload: Partial<Omit<ApiCategory, 'id'>>,
) {
  return updateLocal('categories', id, payload);
}

export function deleteCategory(id: string) {
  return deleteLocal('categories', id);
}

export function deleteTransaction(id: string) {
  return deleteLocal('transactions', id);
}

export async function fetchSavingsGoals(): Promise<ApiSavingsGoal[]> { return localRecords('goals'); }
export async function fetchSavingsGoal(id: string): Promise<ApiSavingsGoal> {
  const goal = (await fetchSavingsGoals()).find(row => row.id === id);
  if (!goal) throw new Error('Savings goal not found on this device.');
  return goal;
}
export function createSavingsGoal(payload: Partial<Omit<ApiSavingsGoal, 'id'>> & Pick<ApiSavingsGoal, 'name' | 'targetAmount'>) {
  return addLocal('goals', { fundedAmount: 0, asset: 'PHP', status: 'draft', ...payload });
}
export function updateSavingsGoal(id: string, payload: Partial<Omit<ApiSavingsGoal, 'id'>>) { return updateLocal('goals', id, payload); }
export function deleteSavingsGoal(id: string) { return deleteLocal('goals', id); }

async function getJson<T>(path: string): Promise<T> {
  if (path.startsWith('/stellar')) throw new Error('Blockchain operations are disabled while financial data stays on this device.');
  const response = await apiFetch(`${getApiBaseUrl()}${path}`, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
  });
  if (!response.ok) throw await apiError(response, path);
  return response.json() as Promise<T>;
}

export function fetchStellarNetwork() {
  return getJson<StellarNetworkStatus>('/stellar/network');
}

export function linkStellarAccount(address: string) {
  return postJson<StellarPortfolio>('/stellar/accounts/link', { address });
}

export function fetchStellarPortfolio(address: string) {
  return getJson<StellarPortfolio>(
    `/stellar/accounts/${encodeURIComponent(address)}`,
  );
}

export function fetchStellarPayments(address: string) {
  return getJson<
    {
      id: string;
      type: string;
      from?: string;
      to?: string;
      amount?: string;
      asset?: string;
      transactionHash: string;
      createdAt: string;
      explorerUrl: string;
    }[]
  >(`/stellar/accounts/${encodeURIComponent(address)}/payments?limit=10`);
}

export function prepareStellarPayment(payload: {
  source: string;
  destination: string;
  amount: string;
  memo?: string;
  idempotencyKey: string;
}) {
  return postJson<StellarSigningRequest>('/stellar/payments/prepare', payload);
}

export function prepareVaultInvocation(payload: {
  source: string;
  action:
    'create_goal' | 'contribute' | 'complete_goal' | 'withdraw' | 'cancel_goal';
  idempotencyKey: string;
  owner?: string;
  contributor?: string;
  assetContractId?: string;
  goalId?: string;
  savingsGoalId?: string;
  targetAmount?: string;
  targetDate?: string;
  amount?: string;
}) {
  return postJson<StellarSigningRequest>('/stellar/vault/prepare', payload);
}

export function fetchVaultGoals(owner: string) {
  return getJson<StellarVaultGoalsResponse>(
    `/stellar/vault/goals/${encodeURIComponent(owner)}`,
  );
}

export function fetchStellarSigningRequest(idempotencyKey: string) {
  return getJson<StellarSigningRequest>(
    `/stellar/signing-requests/${encodeURIComponent(idempotencyKey)}`,
  );
}

export function submitStellarTransaction(payload: {
  signedXdr: string;
  kind: 'classic' | 'soroban';
  idempotencyKey: string;
}) {
  return postJson<StellarTransactionSubmission>(
    '/stellar/transactions/submit',
    payload,
  );
}

export async function createTransaction(payload: Omit<ApiTransaction, 'id'>): Promise<ApiTransaction> {
  return addLocal('transactions', payload);
}

export function updateTransaction(
  id: string,
  payload: Partial<Omit<ApiTransaction, 'id' | 'userId'>>,
) {
  return updateLocal('transactions', id, payload);
}
export function updateBudget(
  id: string,
  payload: Partial<Pick<ApiBudget, 'category' | 'limit' | 'period'>>,
) {
  return updateLocal('budgets', id, payload);
}
export function deleteBudget(id: string) {
  return deleteLocal('budgets', id);
}

export type ApiParsedReceipt = {
  merchant: string;
  amount: number;
  tin?: string;
  currency?: string;
  date: string;
  category?: string;
  tax?: number;
  notes?: string;
  confidence?: number;
};

export async function scanReceiptWithAi(
  uri: string,
  mimeType = 'image/jpeg',
  categories: string[] = [],
): Promise<ApiParsedReceipt> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
    throw new Error('Choose a JPEG, PNG, or WebP image. Convert PDFs to images before scanning.');
  }
  const token = await accessToken();
  const body = new FormData();
  const name = `receipt.${mimeType.split('/')[1]}`;
  let receiptFetch = fetch;
  let tempScanUri: string | undefined;
  if (Platform.OS === 'web') {
    const image = await fetch(uri);
    if (!image.ok) throw new Error('Could not read the receipt image.');
    const blob = await image.blob();
    if (!blob.size || blob.size > 10 * 1024 * 1024) throw new Error('Choose a non-empty receipt image up to 10 MB.');
    body.append('file', blob, name);
  } else {
    const { File } = await import('expo-file-system');
    const { decryptReceiptToTempFile } = await import('./receipt-file');
    // Receipts are encrypted at rest; upload a transient decrypted copy. RN
    // FormData needs a real File (slice() builds a typed-array Blob it rejects).
    tempScanUri = await decryptReceiptToTempFile(uri);
    const file = new File(tempScanUri);
    if (!file.exists || !file.size || file.size > 10 * 1024 * 1024) {
      file.delete();
      throw new Error('Choose an existing, non-empty receipt image up to 10 MB.');
    }
    body.append('file', file);
    receiptFetch = (await import('expo/fetch')).fetch as typeof fetch;
  }
  body.append('categories', JSON.stringify(categories));
  let response: Response;
  try {
    response = await apiFetch(`${getApiBaseUrl()}/receipts/scan`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body,
    }, 60_000, receiptFetch);
  } finally {
    if (tempScanUri) {
      const { File } = await import('expo-file-system');
      new File(tempScanUri).delete();
    }
  }

  if (!response.ok) {
    let errMessage = `Failed to scan receipt (HTTP ${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.message) {
        errMessage = Array.isArray(errJson.message)
          ? errJson.message.join(', ')
          : errJson.message;
      }
    } catch {
      // fallback
    }
    throw new Error(errMessage);
  }

  return response.json() as Promise<ApiParsedReceipt>;
}

export async function readStatementPdf(_uri: string): Promise<string> {
  throw new Error('Server PDF processing is disabled. Import a CSV or JSON file locally.');
}
