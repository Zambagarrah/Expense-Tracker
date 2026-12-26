import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { TransactionFormModal } from './TransactionFormModal';
import { makeTransaction, renderWithProviders } from '../../test/utils';

describe('TransactionFormModal', () => {
  it('keeps the saved category when editing an income transaction', async () => {
    const transaction = makeTransaction({ type: 'income', category: 'gifts', description: 'Birthday money' });
    renderWithProviders(<TransactionFormModal show transaction={transaction} onHide={() => {}} />);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText(/category/i)).toHaveValue('gifts');
  });

  it('saves the untouched category unchanged', async () => {
    const transaction = makeTransaction({ type: 'income', category: 'gifts', description: 'Birthday money' });
    let saved = null;
    const { user } = renderWithProviders(
      <TransactionFormModal show transaction={transaction} onHide={() => {}} onSaved={(_m, tx) => (saved = tx)} />,
    );

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    expect(saved.category).toBe('gifts');
    expect(saved.type).toBe('income');
  });

  it('re-points the category when the type is switched', async () => {
    const { user } = renderWithProviders(<TransactionFormModal show onHide={() => {}} />);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText(/category/i)).toHaveValue('food');

    await user.click(within(dialog).getByRole('button', { name: /^income$/i }));
    expect(within(dialog).getByLabelText(/category/i)).toHaveValue('salary');

    await user.click(within(dialog).getByRole('button', { name: /^expense$/i }));
    expect(within(dialog).getByLabelText(/category/i)).toHaveValue('food');
  });
});
