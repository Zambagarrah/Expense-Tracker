# Expense Tracker

A complete, offline-first personal finance tracker built with React 19, Vite and Bootstrap 5.3.
Record income and expenses, set monthly budgets per category, watch the trends, and export real
CSV/PDF reports. Everyone on a device signs in with just an email and a password, and each account
keeps its own books — all stored privately in your browser, with no server.

---

## Features

### Transactions
- Add, edit, duplicate and delete income or expense entries
- Stable record IDs, so editing a filtered or sorted list always touches the right row
- Inline validation (required fields, positive amounts, sane dates, length limits)
- Bulk selection with bulk delete, plus **undo** on every delete
- "Keep adding" switch for fast multi-entry sessions

### Search, filter and sort
- Full-text search across description, note and category
- Facets: type, category, amount range, and date presets (today, 7/30 days, this month, last month, this year, custom range)
- Sortable columns (date, description, category, amount) with pagination and configurable page size

### Dashboard
- KPI cards: current balance, monthly income, monthly spend and savings rate, each with a month-over-month delta
- 6-month income-vs-expense bar chart and a category donut chart (custom SVG — no chart library)
- Recent activity feed and a live budget-health panel

### Monthly bills
- A recurring checklist that replaces the notebook page you rewrite every month
- Define each bill once (name, category, usual amount, due day) and it appears every month automatically
- Tick a bill off and the expense is recorded for you; un-tick and it is reversed
- Change an amount for a single month without touching the usual figure (e.g. an internet plan that dropped)
- Skip a month for anything you didn't pay, with overdue flags once the due date passes
- Running total, paid and still-to-pay figures, plus a per-month history

### Budgets
- Monthly spending limit per expense category
- Progress bars with "close to limit" and "over budget" states
- Month navigation to review previous periods, plus a list of unbudgeted spending to catch gaps

### Categories
- 15 sensible defaults, split into income and expense sets
- Create your own with a colour and icon, recolour any category inline
- Deleting a category reassigns its transactions to the catch-all bucket instead of losing them

### Data ownership
- Everything persists to `localStorage`, and multiple open tabs stay in sync
- JSON backup and restore, CSV import (flexible header matching), CSV export
- Text-based PDF reports via `jspdf` + `jspdf-autotable` — searchable and selectable, not a screenshot
- One-click reset with confirmation

### Experience
- Real light/dark mode using Bootstrap's `data-bs-theme`, seeded from your OS preference and persisted
- Hash-based routing (`#/dashboard`, `#/transactions`, `#/bills`, `#/budgets`, `#/settings`) so views are bookmarkable
- Toast notifications, confirm dialogs, empty states, and an error boundary
- Ten currencies with locale-aware `Intl` formatting
- Responsive from phone to desktop, keyboard accessible, honours `prefers-reduced-motion`

---

## Tech stack

| Technology | Purpose |
|---|---|
| React 19 + Vite 7 | UI and build tooling |
| Context + `useReducer` | Predictable global state |
| Bootstrap 5.3 + react-bootstrap | Layout, components, native colour modes |
| Bootstrap Icons | Iconography (bundled, no CDN) |
| jspdf + jspdf-autotable | Tabular PDF reports |
| Vitest + Testing Library | Unit and integration tests |
| localStorage | Client-side persistence with schema migration |

---

## Getting started

```bash
yarn install
yarn dev          # http://localhost:5173
```

| Script | Description |
|---|---|
| `yarn dev` | Start the dev server |
| `yarn build` | Production build to `dist/` |
| `yarn preview` | Preview the production build |
| `yarn test` | Run the test suite once |
| `yarn test:watch` | Watch mode |
| `yarn test:coverage` | Coverage report |
| `yarn lint` | ESLint |
| `yarn format` | Prettier |

Requires Node.js 18+.

---

## Project structure

```
src/
├── components/
│   ├── bills/         BillRow, BillFormModal
│   ├── budgets/       BudgetProgress
│   ├── charts/        DonutChart, TrendChart (dependency-free SVG)
│   ├── dashboard/     StatCard, RecentTransactions
│   ├── layout/        NavBar
│   ├── settings/      CategoryManager, DataManager
│   ├── transactions/  TransactionFormModal, TransactionTable, TransactionFilters, Pagination
│   └── ui/            ToastProvider, ConfirmDialog, EmptyState, ErrorBoundary
├── constants/         Categories, currencies, presets, storage keys
├── context/           TransactionContext/Provider, AuthContext/Provider, AccountScope, ToastContext
├── hooks/             useTransactions, useAuth, useToast, useHashRoute
├── store/             transactionReducer (+ tests)
├── utils/             analytics, auth, bills, format, validation, storage, exporters, color, id (+ tests)
├── views/             Auth, Dashboard, Transactions, Bills, Budgets, Settings (+ tests)
├── test/              Vitest setup and render helpers
├── App.jsx
└── main.jsx
```

---

## Data model

```js
// Transaction (billId/billMonth are present only on bill payments)
{ id, type: 'income' | 'expense', amount, description, category, date: 'YYYY-MM-DD', note,
  createdAt, updatedAt, billId?, billMonth? }

// Category
{ id, name, type, color, icon }

// Recurring bill
{ id, name, category, amount, dueDay, active, note, createdAt }

// Per-month bill entry, keyed billRuns['YYYY-MM'][billId].
// A null amount means "use the bill's usual amount".
{ status: 'due' | 'paid' | 'skipped', amount, transactionId }

// Persisted state (localStorage key: expense-tracker.state.v2)
{ version, transactions[], categories[], budgets: { [categoryId]: limit },
  bills[], billRuns, settings, theme }
```

Ticking a bill creates a transaction and stores its id on the month's entry; un-ticking removes it.
Deleting that transaction from the ledger un-ticks the bill, and undoing the deletion re-ticks it, so
the checklist and the ledger can never disagree.

Data written by the earlier version of the app (the `transactions`, `initialBalance` and `theme` keys)
is migrated automatically on first load, then the legacy keys are cleared. Payloads saved before
bills existed are upgraded in place on load.

### CSV import format

Header names are matched case-insensitively, and extra columns are ignored:

```csv
Date,Type,Description,Category,Amount,Note
2024-05-10,Expense,Groceries,Food & Groceries,2500.00,weekly shop
2024-05-01,Income,Salary,Salary,60000.00,
```

Unknown categories are created automatically on import.

---

## Testing

```bash
yarn test
```

191 tests cover the reducer, analytics, bill and formatting helpers, validation, storage migration,
colour contrast, CSV/PDF export helpers, local accounts, and full user journeys through the
dashboard, transactions, bills, budgets and settings views.

---

## Accounts

Sign-up asks for an email and a password (six characters minimum) and nothing else. Accounts are
created and verified entirely in the browser: passwords are stored as PBKDF2-SHA256 hashes with a
per-account salt, and each account's transactions, bills, budgets and settings live under their own
localStorage key, so profiles never see each other's data.

This keeps separate people on a shared device separate — it is not server-grade security. Anyone
with access to the browser profile can read the underlying storage, and a forgotten password cannot
be recovered. Keep a JSON backup of anything you cannot lose.

---

## Privacy

No backend, no analytics, and accounts never leave the device. Your financial data never leaves the
browser — use the JSON backup to move it between devices.
