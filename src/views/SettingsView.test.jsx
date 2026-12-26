import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { SettingsView } from './SettingsView';
import { makeTransaction, renderWithProviders } from '../test/utils';

describe('SettingsView', () => {
  it('changes the display currency', async () => {
    const { user } = renderWithProviders(<SettingsView />, {
      state: { transactions: [makeTransaction({ amount: 1000 })] },
    });

    await user.selectOptions(screen.getByLabelText(/currency/i), 'USD');

    expect(await screen.findByText(/now showing amounts in USD/i)).toBeInTheDocument();
  });

  it('saves the opening balance', async () => {
    const { user } = renderWithProviders(<SettingsView />);

    const input = screen.getByLabelText(/opening balance/i);
    await user.clear(input);
    await user.type(input, '2500');
    await user.click(screen.getByRole('button', { name: /save preferences/i }));

    expect(await screen.findByText(/preferences saved/i)).toBeInTheDocument();
  });

  it('rejects a negative opening balance', async () => {
    const { user } = renderWithProviders(<SettingsView />);

    const input = screen.getByLabelText(/opening balance/i);
    await user.clear(input);
    await user.type(input, '-40');
    await user.click(screen.getByRole('button', { name: /save preferences/i }));

    expect(screen.getByText(/cannot be negative/i)).toBeInTheDocument();
  });

  it('adds a custom category', async () => {
    const { user } = renderWithProviders(<SettingsView />);

    const panel = screen.getByText(/^categories$/i).closest('.card');
    await user.type(within(panel).getByLabelText(/name/i), 'Gym membership');
    await user.click(within(panel).getByRole('button', { name: /add/i }));

    expect(await screen.findByText(/added the “Gym membership” category/i)).toBeInTheDocument();
    expect(within(panel).getByText('Gym membership')).toBeInTheDocument();
  });

  it('prevents duplicate category names', async () => {
    const { user } = renderWithProviders(<SettingsView />);

    const panel = screen.getByText(/^categories$/i).closest('.card');
    await user.type(within(panel).getByLabelText(/name/i), 'Transport');
    await user.click(within(panel).getByRole('button', { name: /add/i }));

    expect(within(panel).getByText(/already exists/i)).toBeInTheDocument();
  });

  it('moves transactions to the fallback category when one is deleted', async () => {
    const { user } = renderWithProviders(<SettingsView />, {
      state: { transactions: [makeTransaction({ category: 'transport' })] },
    });

    const panel = screen.getByText(/^categories$/i).closest('.card');
    await user.click(within(panel).getByRole('button', { name: /delete transport/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/1 transaction\(s\) will move/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /^delete$/i }));

    expect(await screen.findByText(/deleted “Transport”/i)).toBeInTheDocument();
  });

  it('confirms before wiping all data', async () => {
    const { user } = renderWithProviders(<SettingsView />, {
      state: { transactions: [makeTransaction(), makeTransaction()] },
    });

    await user.click(screen.getByRole('button', { name: /^reset$/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /delete everything/i }));

    expect(await screen.findByText(/all data cleared/i)).toBeInTheDocument();
    expect(screen.getByText(/0 transaction\(s\) saved to your account/i)).toBeInTheDocument();
  });
});
