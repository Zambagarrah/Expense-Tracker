import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccountScope } from '../context/AccountScope';
import { AuthProvider } from '../context/AuthProvider';
import { TransactionProvider } from '../context/TransactionProvider';
import { ToastProvider } from '../components/ui/ToastProvider';
import { createInitialState } from '../utils/storage';
import { createId } from '../utils/id';

/** Builds a transaction with sensible defaults for tests. */
export function makeTransaction(overrides = {}) {
  return {
    id: createId('tx'),
    type: 'expense',
    amount: 100,
    description: 'Test entry',
    category: 'food',
    date: '2024-05-10',
    note: '',
    createdAt: '2024-05-10T10:00:00.000Z',
    updatedAt: '2024-05-10T10:00:00.000Z',
    ...overrides,
  };
}

export function makeState(overrides = {}) {
  const base = createInitialState();
  return {
    ...base,
    ...overrides,
    settings: { ...base.settings, ...(overrides.settings ?? {}) },
  };
}

export function makeUser(overrides = {}) {
  return {
    id: 'user_test',
    email: 'test@example.com',
    createdAt: '2024-05-01T10:00:00.000Z',
    ...overrides,
  };
}

/** Renders UI inside the app providers and returns a userEvent instance. */
export function renderWithProviders(ui, { state, user: account = makeUser() } = {}) {
  const user = userEvent.setup();
  const result = render(
    <AuthProvider initialUser={account}>
      <TransactionProvider initialState={makeState(state ?? {})}>
        <ToastProvider>{ui}</ToastProvider>
      </TransactionProvider>
    </AuthProvider>,
  );
  return { user, ...result };
}

/**
 * Renders through the real auth stack - signed out unless localStorage already
 * holds a session. Use this to exercise sign up, sign in and account isolation.
 */
export function renderWithAuth(ui) {
  const user = userEvent.setup();
  const result = render(
    <AuthProvider>
      <AccountScope>
        <ToastProvider>{ui}</ToastProvider>
      </AccountScope>
    </AuthProvider>,
  );
  return { user, ...result };
}
