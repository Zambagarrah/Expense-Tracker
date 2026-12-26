import { beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import App from '../App';
import { renderWithAuth } from '../test/utils';
import { installFakeApi } from '../test/fakeApi';
import { STORAGE_KEY } from '../constants';

let fake;

beforeEach(() => {
  fake = installFakeApi();
});

/** The app checks the session with the server first, so wait for the sign-in screen. */
const waitForSignIn = () => screen.findByRole('button', { name: /^sign in$/i });

async function signUp(user, email, password) {
  await user.click(await screen.findByRole('button', { name: /create an account/i }));
  await user.type(screen.getByLabelText(/^email$/i), email);
  await user.type(screen.getByLabelText(/^password$/i), password);
  await user.type(screen.getByLabelText(/confirm password/i), password);
  await user.click(screen.getByRole('button', { name: /^create account$/i }));
}

async function signIn(user, email, password) {
  await user.type(await screen.findByLabelText(/^email$/i), email);
  await user.type(screen.getByLabelText(/^password$/i), password);
  await user.click(screen.getByRole('button', { name: /^sign in$/i }));
}

async function addTransaction(user, description, amount) {
  await user.click(await screen.findByRole('button', { name: /add your first transaction/i }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText(/description/i), description);
  await user.type(within(dialog).getByLabelText(/amount/i), amount);
  await user.selectOptions(within(dialog).getByLabelText(/category/i), 'food');
  await user.click(within(dialog).getByRole('button', { name: /add transaction/i }));
}

async function signOut(user) {
  await user.click(await screen.findByRole('button', { name: /account menu/i }));
  await user.click(await screen.findByRole('button', { name: /sign out/i }));
}

describe('AuthView', () => {
  it('asks for credentials before showing the tracker', async () => {
    renderWithAuth(<App />);

    expect(await waitForSignIn()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /dashboard/i })).not.toBeInTheDocument();
  });

  it('only asks for an email and a password', async () => {
    renderWithAuth(<App />);
    await waitForSignIn();

    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
  });

  it('creates an account on the server and opens the tracker', async () => {
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await signUp(user, 'sam@example.com', 'hunter22');

    expect(await screen.findByText(/welcome to your expense tracker/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /account menu/i })).toBeInTheDocument();
    const signup = fake.requests.find((r) => r.path === '/api/auth/signup');
    expect(signup.body).toEqual({ email: 'sam@example.com', password: 'hunter22' });
  });

  it('reports invalid emails, short passwords and mismatched confirmations', async () => {
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await user.click(screen.getByRole('button', { name: /create an account/i }));
    await user.type(screen.getByLabelText(/^email$/i), 'sam');
    await user.type(screen.getByLabelText(/^password$/i), 'abc');
    await user.type(screen.getByLabelText(/confirm password/i), 'xyz');
    await user.click(screen.getByRole('button', { name: /^create account$/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(fake.requests.some((r) => r.path === '/api/auth/signup')).toBe(false);
  });

  it('refuses to reuse an email', async () => {
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await signUp(user, 'sam@example.com', 'hunter22');
    await signOut(user);
    await signUp(user, 'sam@example.com', 'another123');

    expect(await screen.findByText(/that email already has an account/i)).toBeInTheDocument();
  });

  it('gives the same message for an unknown email and a wrong password', async () => {
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await signUp(user, 'sam@example.com', 'hunter22');
    await signOut(user);

    await signIn(user, 'nobody@example.com', 'hunter22');
    expect(await screen.findByText(/incorrect email or password/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/^email$/i));
    await signIn(user, 'sam@example.com', 'wrongpass1');
    expect(await screen.findByText(/incorrect email or password/i)).toBeInTheDocument();
  });

  it('signs a returning user back in, case insensitively, and gets their books back', async () => {
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await signUp(user, 'sam@example.com', 'hunter22');
    await addTransaction(user, 'Groceries', '250');
    expect(await screen.findByText('Groceries')).toBeInTheDocument();

    await signOut(user);
    await signIn(user, 'SAM@Example.com', 'hunter22');

    expect(await screen.findByText('Groceries')).toBeInTheDocument();
  });

  it('keeps each account of the books to itself', async () => {
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await signUp(user, 'sam@example.com', 'hunter22');
    await addTransaction(user, 'Groceries', '250');
    expect(await screen.findByText('Groceries')).toBeInTheDocument();
    await signOut(user);

    await signUp(user, 'alex@example.com', 'passw0rd1');

    expect(await screen.findByText(/welcome to your expense tracker/i)).toBeInTheDocument();
    expect(screen.queryByText('Groceries')).not.toBeInTheDocument();
  });

  it('returns to the sign-in screen after signing out', async () => {
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await signUp(user, 'sam@example.com', 'hunter22');
    await signOut(user);

    expect(await waitForSignIn()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /account menu/i })).not.toBeInTheDocument();
  });

  it('stays signed in across a page reload', async () => {
    const first = renderWithAuth(<App />);
    await waitForSignIn();
    await signUp(first.user, 'sam@example.com', 'hunter22');
    expect(await screen.findByRole('button', { name: /account menu/i })).toBeInTheDocument();
    first.unmount();

    renderWithAuth(<App />);

    expect(await screen.findByRole('button', { name: /account menu/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^sign in$/i })).not.toBeInTheDocument();
  });

  it('brings books saved by the old local-only version into the first account', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        transactions: [{ id: 'old-1', type: 'expense', amount: 90, description: 'Old groceries', category: 'food', date: '2024-04-02' }],
      }),
    );
    const { user } = renderWithAuth(<App />);
    await waitForSignIn();

    await signUp(user, 'sam@example.com', 'hunter22');

    expect(await screen.findByText('Old groceries')).toBeInTheDocument();
    await waitFor(() => expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull());
    expect(fake.states.size).toBe(1);
  });
});
