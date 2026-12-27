// Shared application constants: categories, currencies and enumerations.

export const TX_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
};

export const DEFAULT_CATEGORIES = [
  { id: 'salary', name: 'Salary', type: TX_TYPES.INCOME, color: '#15803D', icon: 'bi-cash-stack' },
  { id: 'business', name: 'Business', type: TX_TYPES.INCOME, color: '#0F766E', icon: 'bi-briefcase' },
  { id: 'investments', name: 'Investments', type: TX_TYPES.INCOME, color: '#0E7490', icon: 'bi-graph-up-arrow' },
  { id: 'gifts', name: 'Gifts', type: TX_TYPES.INCOME, color: '#A16207', icon: 'bi-gift' },
  { id: 'other-income', name: 'Other Income', type: TX_TYPES.INCOME, color: '#4D7C0F', icon: 'bi-plus-circle' },

  { id: 'food', name: 'Food & Groceries', type: TX_TYPES.EXPENSE, color: '#C2410C', icon: 'bi-basket' },
  { id: 'transport', name: 'Transport', type: TX_TYPES.EXPENSE, color: '#334155', icon: 'bi-bus-front' },
  { id: 'housing', name: 'Rent & Housing', type: TX_TYPES.EXPENSE, color: '#7C5E3C', icon: 'bi-house-door' },
  { id: 'utilities', name: 'Utilities', type: TX_TYPES.EXPENSE, color: '#0E7490', icon: 'bi-lightning-charge' },
  { id: 'health', name: 'Health', type: TX_TYPES.EXPENSE, color: '#BE185D', icon: 'bi-heart-pulse' },
  { id: 'education', name: 'Education', type: TX_TYPES.EXPENSE, color: '#854D0E', icon: 'bi-mortarboard' },
  { id: 'entertainment', name: 'Entertainment', type: TX_TYPES.EXPENSE, color: '#9F1239', icon: 'bi-controller' },
  { id: 'subscriptions', name: 'Subscriptions', type: TX_TYPES.EXPENSE, color: '#0F766E', icon: 'bi-arrow-repeat' },
  { id: 'personal-care', name: 'Personal Care', type: TX_TYPES.EXPENSE, color: '#DB2777', icon: 'bi-scissors' },
  { id: 'shopping', name: 'Shopping', type: TX_TYPES.EXPENSE, color: '#CA8A04', icon: 'bi-bag' },
  { id: 'savings', name: 'Savings & Investing', type: TX_TYPES.EXPENSE, color: '#15803D', icon: 'bi-piggy-bank' },
  { id: 'other-expense', name: 'Other Expense', type: TX_TYPES.EXPENSE, color: '#78716C', icon: 'bi-three-dots' },
];

export const CURRENCIES = [
  { code: 'KES', label: 'Kenyan Shilling', locale: 'en-KE' },
  { code: 'USD', label: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', label: 'Euro', locale: 'de-DE' },
  { code: 'GBP', label: 'British Pound', locale: 'en-GB' },
  { code: 'NGN', label: 'Nigerian Naira', locale: 'en-NG' },
  { code: 'ZAR', label: 'South African Rand', locale: 'en-ZA' },
  { code: 'UGX', label: 'Ugandan Shilling', locale: 'en-UG' },
  { code: 'TZS', label: 'Tanzanian Shilling', locale: 'en-TZ' },
  { code: 'INR', label: 'Indian Rupee', locale: 'en-IN' },
  { code: 'JPY', label: 'Japanese Yen', locale: 'ja-JP' },
];

export const DATE_PRESETS = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'month', label: 'This month' },
  { id: 'lastMonth', label: 'Last month' },
  { id: 'year', label: 'This year' },
  { id: 'custom', label: 'Custom range' },
];

export const SORT_FIELDS = [
  { id: 'date', label: 'Date' },
  { id: 'amount', label: 'Amount' },
  { id: 'description', label: 'Description' },
  { id: 'category', label: 'Category' },
  { id: 'type', label: 'Type' },
];

export const PAGE_SIZES = [10, 25, 50, 100];

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2' },
  { id: 'transactions', label: 'Transactions', icon: 'bi-list-ul' },
  { id: 'bills', label: 'Bills', icon: 'bi-receipt-cutoff' },
  { id: 'budgets', label: 'Budgets', icon: 'bi-bullseye' },
  { id: 'settings', label: 'Settings', icon: 'bi-gear' },
];

export const BILL_STATUS = {
  DUE: 'due',
  PAID: 'paid',
  SKIPPED: 'skipped',
};

export const STORAGE_KEY = 'expense-tracker.state.v2';
export const ACCOUNTS_KEY = 'expense-tracker.accounts.v1';
export const SESSION_KEY = 'expense-tracker.session.v1';
export const SCHEMA_VERSION = 3;

/** Window event asking the data store to send any unsaved changes before sign-out. */
export const SAVE_FLUSH_EVENT = 'expense-tracker:flush-saves';
