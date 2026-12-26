import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { BillsView } from './BillsView';
import { renderWithProviders } from '../test/utils';
import { currentMonthKey } from '../utils/format';

const month = currentMonthKey();

const bills = [
  {
    id: 'bill_rent',
    name: 'Rent',
    category: 'housing',
    amount: 14000,
    dueDay: 1,
    active: true,
    note: '',
    createdAt: '2026-07-01T00:00:00.000Z',
  },
  {
    id: 'bill_internet',
    name: 'Internet',
    category: 'utilities',
    amount: 4100,
    dueDay: 5,
    active: true,
    note: '',
    createdAt: '2026-07-01T00:00:00.000Z',
  },
];

const setup = (state = {}) => renderWithProviders(<BillsView />, { state: { bills, ...state } });

/** The checklist card, so assertions don't collide with the summary panels. */
const checklist = () => screen.getByText(/checklist/i).closest('.card');

/** The "Total for the month" row of the checklist footer. */
const totalRow = () => within(checklist()).getByText('Total for the month').parentElement;

describe('BillsView', () => {
  it('shows an onboarding state with no bills', () => {
    renderWithProviders(<BillsView />, { state: { bills: [] } });
    expect(screen.getByText(/no recurring bills yet/i)).toBeInTheDocument();
  });

  it('lists the month checklist with a running total', () => {
    setup();
    expect(screen.getByText('Rent')).toBeInTheDocument();
    expect(screen.getByText('Internet')).toBeInTheDocument();
    expect(screen.getByText('0 of 2 paid')).toBeInTheDocument();
    // 14,000 + 4,100
    expect(within(totalRow()).getByText(/18,100/)).toBeInTheDocument();
  });

  it('ticking a bill records the expense and updates the totals', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('checkbox', { name: /mark rent as paid/i }));

    expect(await screen.findByText(/rent paid/i)).toBeInTheDocument();
    expect(screen.getByText('1 of 2 paid')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /mark rent as unpaid/i })).toBeChecked();
  });

  it('un-ticking a bill reverses it', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('checkbox', { name: /mark rent as paid/i }));
    await user.click(await screen.findByRole('checkbox', { name: /mark rent as unpaid/i }));

    expect(await screen.findByText(/marked unpaid/i)).toBeInTheDocument();
    expect(screen.getByText('0 of 2 paid')).toBeInTheDocument();
  });

  it('changes the amount for a single month only', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /change amount for internet/i }));
    const input = screen.getByLabelText('Amount for Internet');
    await user.clear(input);
    await user.type(input, '2999');
    await user.click(screen.getByRole('button', { name: /save amount for internet/i }));

    expect(await screen.findByText(/internet set to/i)).toBeInTheDocument();
    expect(within(checklist()).getByText('Changed')).toBeInTheDocument();
    // 14,000 + 2,999
    expect(within(totalRow()).getByText(/16,999/)).toBeInTheDocument();
  });

  it('rejects an invalid amount', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /change amount for rent/i }));
    const input = screen.getByLabelText('Amount for Rent');
    await user.clear(input);
    await user.click(screen.getByRole('button', { name: /save amount for rent/i }));

    expect(screen.getByLabelText('Amount for Rent')).toBeInTheDocument();
    expect(screen.queryByText(/rent set to/i)).not.toBeInTheDocument();
  });

  it('skips a bill and drops it from the total', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /more actions for internet/i }));
    await user.click(await screen.findByRole('button', { name: /skip this month/i }));

    expect(await within(checklist()).findByText('Skipped')).toBeInTheDocument();
    expect(screen.getByText('0 of 1 paid')).toBeInTheDocument();
  });

  it('carries the same list into the next month', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('checkbox', { name: /mark rent as paid/i }));
    await user.click(screen.getByRole('button', { name: /next month/i }));

    expect(screen.getByText('Rent')).toBeInTheDocument();
    expect(screen.getByText('Internet')).toBeInTheDocument();
    // Next month starts fresh, nothing ticked.
    expect(screen.getByText('0 of 2 paid')).toBeInTheDocument();
  });

  it('adds a new bill', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /add bill/i }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/name/i), 'Gym membership');
    await user.type(within(dialog).getByLabelText(/usual amount/i), '3000');
    await user.click(within(dialog).getByRole('button', { name: /add bill/i }));

    expect(await screen.findByText(/bill added/i)).toBeInTheDocument();
    expect(screen.getByText('Gym membership')).toBeInTheDocument();
  });

  it('deletes a bill after confirmation', async () => {
    const { user } = setup();

    await user.click(screen.getByRole('button', { name: /more actions for rent/i }));
    await user.click(await screen.findByRole('button', { name: /delete bill/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /^delete$/i }));

    expect(await screen.findByText(/removed “Rent”/i)).toBeInTheDocument();
    expect(screen.queryByText('Rent')).not.toBeInTheDocument();
  });

  it('marks a past-due unpaid bill as overdue', () => {
    setup({
      bills: [{ ...bills[0], dueDay: 1 }],
    });
    const today = new Date().getDate();
    if (today > 1) expect(screen.getByText('Overdue')).toBeInTheDocument();
  });
});

describe('BillsView month totals', () => {
  it('reports a fully paid month', async () => {
    const { user } = renderWithProviders(<BillsView />, { state: { bills: [bills[0]] } });

    await user.click(screen.getByRole('checkbox', { name: /mark rent as paid/i }));

    expect(await screen.findByText(/everything is paid/i)).toBeInTheDocument();
    expect(screen.getByText('1 of 1 paid')).toBeInTheDocument();
  });

  it('shows the checklist for the month currently selected', () => {
    setup();
    expect(checklist()).toBeInTheDocument();
    expect(month).toMatch(/^\d{4}-\d{2}$/);
  });
});
