import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { TransactionsView } from './TransactionsView';
import { makeTransaction, renderWithProviders } from '../test/utils';

const transactions = [
  makeTransaction({ id: 't1', description: 'Rent', amount: 1200, category: 'housing', date: '2024-05-02' }),
  makeTransaction({ id: 't2', description: 'Groceries', amount: 300, category: 'food', date: '2024-05-15' }),
  makeTransaction({
    id: 't3',
    description: 'Salary',
    amount: 5000,
    type: 'income',
    category: 'salary',
    date: '2024-05-01',
  }),
];

const setup = () => renderWithProviders(<TransactionsView />, { state: { transactions } });

describe('TransactionsView', () => {
  it('lists every transaction', () => {
    setup();
    expect(screen.getByRole('button', { name: /edit rent/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit groceries/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit salary/i })).toBeInTheDocument();
  });

  it('filters by search term', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText(/search/i), 'rent');

    expect(screen.getByText('Rent')).toBeInTheDocument();
    expect(screen.queryByText('Groceries')).not.toBeInTheDocument();
  });

  it('filters by type', async () => {
    const { user } = setup();
    await user.selectOptions(screen.getByLabelText(/type/i), 'income');

    expect(screen.getByRole('button', { name: /edit salary/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /edit rent/i })).not.toBeInTheDocument();
  });

  it('clears active filters', async () => {
    const { user } = setup();
    await user.type(screen.getByLabelText(/search/i), 'zzz');
    expect(screen.getByText(/no transactions found/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(screen.getByText('Rent')).toBeInTheDocument();
  });

  it('deletes a transaction after confirmation and offers an undo', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /delete rent/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /^delete$/i }));

    expect(screen.queryByText('Rent')).not.toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: /undo/i }));
    expect(await screen.findByText('Rent')).toBeInTheDocument();
  });

  it('edits an existing transaction', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /edit groceries/i }));
    const dialog = await screen.findByRole('dialog');
    const description = within(dialog).getByLabelText(/description/i);
    await user.clear(description);
    await user.type(description, 'Supermarket run');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Supermarket run')).toBeInTheDocument();
    expect(screen.queryByText('Groceries')).not.toBeInTheDocument();
  });

  it('duplicates a transaction', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /duplicate rent/i }));

    expect(await screen.findAllByText('Rent')).toHaveLength(2);
  });

  it('bulk deletes the current selection', async () => {
    const { user } = setup();

    await user.click(screen.getByLabelText(/select all transactions/i));
    await user.click(screen.getByRole('button', { name: /delete selected/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /^delete$/i }));

    expect(await screen.findByText(/no transactions found/i)).toBeInTheDocument();
  });

  it('sorts by amount when the header is clicked', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /sort by amount/i }));

    const rows = screen.getAllByRole('row').slice(1);
    expect(within(rows[0]).getByRole('button', { name: /edit salary/i })).toBeInTheDocument();
  });
});
