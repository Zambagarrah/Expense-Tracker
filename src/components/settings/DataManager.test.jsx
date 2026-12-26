import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { DataManager } from './DataManager';
import { makeTransaction, renderWithProviders } from '../../test/utils';
import * as exporters from '../../utils/exporters';

const uploadFile = (input, content, name, type) => {
  const file = new File([content], name, { type });
  // The file inputs are visually hidden, so drive them through change events.
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
};

const fileInput = (accept) => document.querySelector(`input[type="file"][accept*="${accept}"]`);

describe('DataManager', () => {
  it('imports transactions from a CSV file', async () => {
    const { user } = renderWithProviders(<DataManager />);

    uploadFile(
      fileInput('csv'),
      'Date,Type,Description,Category,Amount\n2024-05-01,Expense,Books,Education,1200\n',
      'data.csv',
      'text/csv',
    );

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/add 1 transaction/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /import/i }));

    expect(await screen.findByText(/imported 1 transactions/i)).toBeInTheDocument();
    expect(screen.getByText(/deletes 1 transaction/i)).toBeInTheDocument();
  });

  it('rejects a CSV with no usable rows', async () => {
    renderWithProviders(<DataManager />);

    uploadFile(fileInput('csv'), 'nothing here', 'bad.csv', 'text/csv');

    expect(await screen.findByText(/no importable rows/i)).toBeInTheDocument();
  });

  it('restores a JSON backup', async () => {
    const { user } = renderWithProviders(<DataManager />);

    const backup = JSON.stringify({
      version: 2,
      transactions: [{ type: 'expense', amount: 40, description: 'Tea', category: 'food', date: '2024-05-01' }],
    });
    uploadFile(fileInput('json'), backup, 'backup.json', 'application/json');

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /restore/i }));

    expect(await screen.findByText(/backup restored/i)).toBeInTheDocument();
  });

  it('reports an invalid backup file', async () => {
    renderWithProviders(<DataManager />);

    uploadFile(fileInput('json'), '{broken', 'backup.json', 'application/json');

    expect(await screen.findByText(/not a valid backup/i)).toBeInTheDocument();
  });

  it('exports a JSON backup', async () => {
    const spy = vi.spyOn(exporters, 'exportJSON').mockReturnValue('backup.json');
    const { user } = renderWithProviders(<DataManager />, { state: { transactions: [makeTransaction()] } });

    await user.click(screen.getByRole('button', { name: /backup \(json\)/i }));

    expect(spy).toHaveBeenCalled();
    expect(await screen.findByText(/backup saved/i)).toBeInTheDocument();
  });

  it('warns instead of exporting an empty ledger', async () => {
    const { user } = renderWithProviders(<DataManager />);

    await user.click(screen.getByRole('button', { name: /export all \(csv\)/i }));

    expect(await screen.findByText(/nothing to export/i)).toBeInTheDocument();
  });
});
