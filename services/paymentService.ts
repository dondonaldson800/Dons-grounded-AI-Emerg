// Payment service managing Cash App, PayPal, Stripe configurations and Direct Bank ACH Payouts

export interface BankPayoutDetails {
  bankName: string;
  accountNumberMasked: string;
  accountLast4: string;
  status: 'VERIFIED_ACTIVE' | 'PROCESSING' | 'UNCONFIGURED';
  payoutSchedule: string;
  currency: string;
}

export interface PaymentConfig {
  cashAppTag: string; // Set via VITE_CASHAPP_CASHTAG environment variable
  payPalTag: string; // Set via VITE_PAYPAL_TAG environment variable
  payPalEmail: string; // Set via VITE_PAYPAL_EMAIL environment variable
  stripePublicKey: string; // Set via VITE_STRIPE_PUBLIC_KEY environment variable
  stripeAccountId?: string; // Set via VITE_STRIPE_ACCOUNT_ID environment variable
  stripePaymentLinkBasic: string;
  stripePaymentLinkPro: string;
  stripePaymentLinkElite: string;
  stripePaymentLinkTokensStarter: string;
  stripePaymentLinkTokensCreator: string;
  stripePaymentLinkTokensPro: string;
  stripePaymentLinkTokensVault: string;
  isStripeTestMode: boolean;
  stripeConnected: boolean;
  // Non-sensitive payout destination metadata (full ACH/bank details must stay in provider dashboards, never in client bundles)
  bankName: string;
  bankAccountNumberMasked: string;
  bankAccountLast4: string;
  bankPayoutStatus: string;
  bankPayoutSchedule: string;
}

export interface PaymentTransaction {
  id: string;
  provider: 'cashapp' | 'paypal' | 'stripe';
  amount: number;
  itemType: 'subscription' | 'tokens';
  tier?: string;
  tokenAmount?: number;
  date: string;
  status: 'completed' | 'pending';
  customerEmail?: string;
  referenceId: string;
  payoutDestination?: string;
}

const env = typeof import.meta !== 'undefined' ? import.meta.env : undefined;
const payoutLast4 = env?.VITE_PAYOUT_ACCOUNT_LAST4 || '';
const payoutBankName = env?.VITE_PAYOUT_BANK_NAME || '';

const DEFAULT_CONFIG: PaymentConfig = {
  cashAppTag: env?.VITE_CASHAPP_CASHTAG || '',
  payPalTag: env?.VITE_PAYPAL_TAG || '',
  payPalEmail: env?.VITE_PAYPAL_EMAIL || '',
  stripePublicKey: env?.VITE_STRIPE_PUBLIC_KEY || '',
  stripeAccountId: env?.VITE_STRIPE_ACCOUNT_ID || '',
  stripePaymentLinkBasic: env?.VITE_STRIPE_PAYMENT_LINK_BASIC || 'https://buy.stripe.com/6oU7sDdIf9NpgrjePacMM09',
  stripePaymentLinkPro: env?.VITE_STRIPE_PAYMENT_LINK_PRO || 'https://buy.stripe.com/bJe28j1Zx7FhgrjePacMM01',
  stripePaymentLinkElite: env?.VITE_STRIPE_PAYMENT_LINK_ELITE || 'https://buy.stripe.com/5kQeV59rZ1gT5MF4awcMM08',
  stripePaymentLinkTokensStarter: env?.VITE_STRIPE_PAYMENT_LINK_TOKENS_STARTER || 'https://buy.stripe.com/7sYfZ90Vt2kXb6ZdL6cMM03',
  stripePaymentLinkTokensCreator: env?.VITE_STRIPE_PAYMENT_LINK_TOKENS_CREATOR || 'https://buy.stripe.com/14A8wHdIf8Jl2At7mIcMM04',
  stripePaymentLinkTokensPro: env?.VITE_STRIPE_PAYMENT_LINK_TOKENS_PRO || 'https://buy.stripe.com/4gMdR1gUre3F4IBayUcMM05',
  stripePaymentLinkTokensVault: env?.VITE_STRIPE_PAYMENT_LINK_TOKENS_VAULT || 'https://buy.stripe.com/28E7sDdIfbVxb6Z22ocMM06',
  isStripeTestMode: false,
  stripeConnected: Boolean(env?.VITE_STRIPE_PUBLIC_KEY || env?.VITE_STRIPE_PAYMENT_LINK_PRO),
  bankName: payoutBankName,
  bankAccountNumberMasked: payoutLast4 ? `•••• •••• •••• ${payoutLast4}` : '',
  bankAccountLast4: payoutLast4,
  bankPayoutStatus: payoutBankName ? 'VERIFIED_ACTIVE' : 'MANAGED_IN_PROVIDER',
  bankPayoutSchedule: 'Managed via Stripe / PayPal / Cash App payout settings',
};

const STORAGE_KEY_CONFIG = 'dons_empire_payment_config';
const STORAGE_KEY_TXS = 'dons_empire_payment_transactions';

export function getPaymentConfig(): PaymentConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        cashAppTag: parsed.cashAppTag || DEFAULT_CONFIG.cashAppTag,
        payPalTag: parsed.payPalTag || DEFAULT_CONFIG.payPalTag,
        payPalEmail: parsed.payPalEmail || DEFAULT_CONFIG.payPalEmail,
        stripePublicKey: parsed.stripePublicKey || DEFAULT_CONFIG.stripePublicKey,
        stripeAccountId: parsed.stripeAccountId || DEFAULT_CONFIG.stripeAccountId,
        stripePaymentLinkBasic: parsed.stripePaymentLinkBasic || DEFAULT_CONFIG.stripePaymentLinkBasic,
        stripePaymentLinkPro: parsed.stripePaymentLinkPro || DEFAULT_CONFIG.stripePaymentLinkPro,
        stripePaymentLinkElite: parsed.stripePaymentLinkElite || DEFAULT_CONFIG.stripePaymentLinkElite,
        stripePaymentLinkTokensStarter: parsed.stripePaymentLinkTokensStarter || DEFAULT_CONFIG.stripePaymentLinkTokensStarter,
        stripePaymentLinkTokensCreator: parsed.stripePaymentLinkTokensCreator || DEFAULT_CONFIG.stripePaymentLinkTokensCreator,
        stripePaymentLinkTokensPro: parsed.stripePaymentLinkTokensPro || DEFAULT_CONFIG.stripePaymentLinkTokensPro,
        stripePaymentLinkTokensVault: parsed.stripePaymentLinkTokensVault || DEFAULT_CONFIG.stripePaymentLinkTokensVault,
        isStripeTestMode: Boolean(parsed.isStripeTestMode),
        stripeConnected: parsed.stripeConnected !== undefined ? Boolean(parsed.stripeConnected) : DEFAULT_CONFIG.stripeConnected,
        bankName: parsed.bankName || DEFAULT_CONFIG.bankName,
        bankAccountNumberMasked: parsed.bankAccountNumberMasked || DEFAULT_CONFIG.bankAccountNumberMasked,
        bankAccountLast4: parsed.bankAccountLast4 || DEFAULT_CONFIG.bankAccountLast4,
        bankPayoutStatus: parsed.bankPayoutStatus || DEFAULT_CONFIG.bankPayoutStatus,
        bankPayoutSchedule: parsed.bankPayoutSchedule || DEFAULT_CONFIG.bankPayoutSchedule,
      };
    }
  } catch (err) {
    console.warn('Failed to parse payment config', err);
  }
  return DEFAULT_CONFIG;
}

export function savePaymentConfig(config: Partial<PaymentConfig>): PaymentConfig {
  const current = getPaymentConfig();
  const updated: PaymentConfig = { ...current, ...config };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to save payment config', err);
    }
  }
  return updated;
}

export function getTransactions(): PaymentTransaction[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TXS);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn('Failed to load transactions', err);
  }
  return [];
}

export function recordTransaction(tx: Omit<PaymentTransaction, 'id' | 'date' | 'referenceId'>): PaymentTransaction {
  const cfg = getPaymentConfig();
  const accountSuffix = cfg.bankAccountLast4 ? ` (••••${cfg.bankAccountLast4})` : '';
  let payoutDestination = `ACH Direct Deposit${accountSuffix}`;
  if (tx.provider === 'cashapp') {
    payoutDestination = `Cash App (${cfg.cashAppTag || 'Unconfigured'}) ➔ Bank Direct Deposit${accountSuffix}`;
  } else if (tx.provider === 'paypal') {
    payoutDestination = `PayPal (${cfg.payPalEmail || 'Unconfigured'}) ➔ ACH Transfer${accountSuffix}`;
  } else if (tx.provider === 'stripe') {
    payoutDestination = `Stripe Payouts ➔ ACH Direct Deposit${accountSuffix}`;
  }

  const newTx: PaymentTransaction = {
    ...tx,
    id: `TX-${Date.now().toString(36).toUpperCase()}`,
    date: new Date().toISOString(),
    referenceId: `DON-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    payoutDestination,
  };

  if (typeof window !== 'undefined') {
    try {
      const txs = getTransactions();
      const updated = [newTx, ...txs].slice(0, 50);
      localStorage.setItem(STORAGE_KEY_TXS, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to record transaction', err);
    }
  }

  return newTx;
}

export function formatCashAppUrl(tag: string, amount?: number): string {
  const cleanTag = tag.replace(/^\$+/, '').trim();
  if (!cleanTag) return '';
  if (amount && amount > 0) {
    return `https://cash.app/$${cleanTag}/${amount}`;
  }
  return `https://cash.app/$${cleanTag}`;
}

export function formatPayPalUrl(tagOrEmail: string, amount?: number): string {
  const clean = tagOrEmail.replace('@', '').replace('https://paypal.me/', '').trim();
  if (!clean) return '';
  if (clean.includes('.')) {
    return `https://paypal.me/${clean.split('.')[0]}/${amount || ''}`;
  }
  if (amount && amount > 0) {
    return `https://paypal.me/${clean}/${amount}`;
  }
  return `https://paypal.me/${clean}`;
}
