import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import App from './App';
import { renderWithProviders, makeTransaction } from './test/utils';

describe('App', () => {
  it('shows the onboarding empty state when there is no data', () => {
    renderWithProviders(<App />);
    expect(screen.getByText(/welcome to your expense tracker/i)).toBeInTheDocument();
  });

  it('records a transaction end to end and updates the balance', async () => {
    const { user } = renderWithProviders(<App />, { state: { settings: { initialBalance: 1000 } } });

    await user.click(screen.getByRole('button', { name: /add your first transaction/i }));

    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/description/i), 'Groceries');
    await user.type(within(dialog).getByLabelText(/amount/i), '250');
    await user.selectOptions(within(dialog).getByLabelText(/category/i), 'food');
    await user.click(within(dialog).getByRole('button', { name: /add transaction/i }));

    expect(await screen.findByText(/transaction added/i)).toBeInTheDocument();
    expect(await screen.findByText('Groceries')).toBeInTheDocument();
    // 1000 opening balance - 250 expense
    expect(screen.getAllByText(/750/).length).toBeGreaterThan(0);
  });

  it('blocks invalid submissions with inline errors', async () => {
    const { user } = renderWithProviders(<App />);

    await user.click(screen.getByRole('button', { name: /add your first transaction/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /add transaction/i }));

    expect(await within(dialog).findByText(/description is required/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/amount is required/i)).toBeInTheDocument();
  });

  it('navigates between views', async () => {
    const { user } = renderWithProviders(<App />, {
      state: { transactions: [makeTransaction({ description: 'Rent', amount: 1200, category: 'housing' })] },
    });

    await user.click(screen.getByRole('button', { name: /budgets/i }));
    expect(await screen.findByRole('heading', { name: 'Budgets' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /settings/i }));
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByLabelText(/currency/i)).toBeInTheDocument();
  });

  it('toggles the colour theme', async () => {
    const { user } = renderWithProviders(<App />);
    const initial = document.documentElement.getAttribute('data-bs-theme');

    await user.click(screen.getByRole('button', { name: /switch to (dark|light) mode/i }));

    expect(document.documentElement.getAttribute('data-bs-theme')).not.toBe(initial);
  });
});
