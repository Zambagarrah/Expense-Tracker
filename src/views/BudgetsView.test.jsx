import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { BudgetsView } from './BudgetsView';
import { makeTransaction, renderWithProviders } from '../test/utils';
import { currentMonthKey } from '../utils/format';

const thisMonth = `${currentMonthKey()}-05`;

const state = {
  transactions: [
    makeTransaction({ id: 'b1', description: 'Rent', amount: 1200, category: 'housing', date: thisMonth }),
    makeTransaction({ id: 'b2', description: 'Shopping', amount: 400, category: 'food', date: thisMonth }),
  ],
  budgets: { housing: 1000 },
};

describe('BudgetsView', () => {
  it('shows existing budgets and flags overspending', () => {
    renderWithProviders(<BudgetsView />, { state });

    expect(screen.getByText(/rent & housing/i)).toBeInTheDocument();
    expect(screen.getByText(/over budget/i)).toBeInTheDocument();
  });

  it('lists categories that have spending but no budget', () => {
    renderWithProviders(<BudgetsView />, { state });

    const panel = screen.getByText(/unbudgeted spending/i).closest('.card');
    expect(within(panel).getByText(/food & groceries/i)).toBeInTheDocument();
  });

  it('adds a new budget', async () => {
    const { user } = renderWithProviders(<BudgetsView />, { state });

    await user.selectOptions(screen.getByLabelText(/^category$/i), 'food');
    await user.type(screen.getByLabelText(/monthly limit/i), '500');
    await user.click(screen.getByRole('button', { name: /set budget/i }));

    expect(await screen.findByText(/budget set for/i)).toBeInTheDocument();
    const tracked = screen.getByText(/tracked budgets/i).closest('.card');
    expect(within(tracked).getByText(/food & groceries/i)).toBeInTheDocument();
  });

  it('rejects a budget without an amount', async () => {
    const { user } = renderWithProviders(<BudgetsView />, { state });

    await user.selectOptions(screen.getByLabelText(/^category$/i), 'food');
    await user.click(screen.getByRole('button', { name: /set budget/i }));

    expect(screen.getByText(/enter an amount/i)).toBeInTheDocument();
  });

  it('removes a budget', async () => {
    const { user } = renderWithProviders(<BudgetsView />, { state });

    await user.click(screen.getByRole('button', { name: /remove/i }));

    expect(await screen.findByText(/no budgets yet/i)).toBeInTheDocument();
  });
});

describe('BudgetsView inline editing', () => {
  it('updates a limit through the inline editor', async () => {
    const { user } = renderWithProviders(<BudgetsView />, { state });

    await user.click(screen.getByRole('button', { name: /edit/i }));
    const input = screen.getByLabelText(/new monthly limit for rent & housing/i);
    await user.clear(input);
    await user.type(input, '3000');
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(await screen.findByText(/updated the rent & housing budget/i)).toBeInTheDocument();
    expect(screen.getAllByText(/ksh 3,000\.00/i).length).toBeGreaterThan(0);
  });

  it('rejects an empty limit and keeps the editor open', async () => {
    const { user } = renderWithProviders(<BudgetsView />, { state });

    await user.click(screen.getByRole('button', { name: /edit/i }));
    await user.clear(screen.getByLabelText(/new monthly limit for rent & housing/i));
    await user.click(screen.getByRole('button', { name: /^save$/i }));

    expect(screen.getByText(/enter an amount/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/new monthly limit for rent & housing/i)).toBeInTheDocument();
  });
});
