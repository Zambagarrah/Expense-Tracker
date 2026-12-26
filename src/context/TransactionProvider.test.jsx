import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { SAVE_FLUSH_EVENT } from '../constants';
import { TransactionProvider } from './TransactionProvider';
import { useTransactions } from '../hooks/useTransactions';
import { makeState } from '../test/utils';

function Probe() {
  const { transactions, theme, settings, saveStatus, addTransaction } = useTransactions();
  return (
    <div>
      <span data-testid="count">{transactions.length}</span>
      <span data-testid="theme">{theme}</span>
      <span data-testid="currency">{settings.currency}</span>
      <span data-testid="save">{saveStatus}</span>
      <button
        type="button"
        onClick={() =>
          addTransaction({ type: 'expense', amount: 10, description: 'X', category: 'food', date: '2024-05-01' })
        }
      >
        add
      </button>
    </div>
  );
}

const renderProvider = ({ state, onSave } = {}) =>
  render(
    <TransactionProvider initialState={makeState(state ?? {})} onSave={onSave}>
      <Probe />
    </TransactionProvider>,
  );

const addOne = () => act(() => screen.getByRole('button', { name: 'add' }).click());
const pause = (ms) => act(() => new Promise((resolve) => setTimeout(resolve, ms)));

describe('TransactionProvider', () => {
  it('does not send the state it was given back to the server', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderProvider({ state: { settings: { currency: 'USD' } }, onSave });

    await pause(600);
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByTestId('currency')).toHaveTextContent('USD');
  });

  it('saves a change to the server after a short pause', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderProvider({ onSave });

    addOne();

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const [snapshot] = onSave.mock.calls[0];
    expect(snapshot.transactions).toHaveLength(1);
    await waitFor(() => expect(screen.getByTestId('save')).toHaveTextContent('saved'));
  });

  it('applies the theme to the document element', () => {
    renderProvider({ state: { theme: 'dark' } });
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
  });

  it('sends saves one at a time, so the newest state always lands last', async () => {
    const resolvers = [];
    const onSave = vi.fn(() => new Promise((resolve) => resolvers.push(resolve)));
    renderProvider({ onSave });

    addOne();
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));

    addOne();
    await pause(600);
    expect(onSave).toHaveBeenCalledTimes(1); // second save waits for the first

    act(() => resolvers[0]());
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    expect(onSave.mock.calls[1][0].transactions).toHaveLength(2);
  });

  it('shows an error when the server rejects a save', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('offline'));
    renderProvider({ onSave });

    addOne();

    await waitFor(() => expect(screen.getByTestId('save')).toHaveTextContent('error'));
  });

  it('sends a waiting change immediately when the page is hidden', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderProvider({ onSave });

    addOne();
    act(() => window.dispatchEvent(new Event('pagehide')));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ transactions: expect.any(Array) }), {
      keepalive: true,
    });
  });

  it('sends pending changes and reports back when asked to flush (used before sign-out)', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    renderProvider({ onSave });

    addOne();
    const done = vi.fn();
    act(() => window.dispatchEvent(new CustomEvent(SAVE_FLUSH_EVENT, { detail: done })));

    await waitFor(() => expect(done).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('does nothing without a save handler (signed-out and test use)', async () => {
    renderProvider();
    addOne();
    await pause(600);
    expect(screen.getByTestId('count')).toHaveTextContent('1');
  });
});
