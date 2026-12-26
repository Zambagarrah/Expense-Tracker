import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext';
import { api } from '../api/client';
import { ACCOUNTS_KEY, SAVE_FLUSH_EVENT, SESSION_KEY } from '../constants';
import { safeRemoveItem } from '../utils/storage';

/** Turns a failed API call into the { field: message } shape the forms expect. */
function errorsFrom(err) {
  if (err?.body?.errors) return err.body.errors;
  return { form: err?.message || 'Something went wrong. Please try again.' };
}

/** Asks the data store to send unsaved changes, giving up after two seconds. */
function waitForPendingSaves() {
  return new Promise((resolve) => {
    const timeout = setTimeout(resolve, 2000);
    const done = () => {
      clearTimeout(timeout);
      resolve();
    };
    window.dispatchEvent(new CustomEvent(SAVE_FLUSH_EVENT, { detail: done }));
  });
}

export function AuthProvider({ children, initialUser }) {
  const [user, setUser] = useState(initialUser ?? null);
  // Until the server has answered "who is signed in?", the app shows nothing,
  // so a signed-in user is never flashed the sign-in screen.
  const [checked, setChecked] = useState(Boolean(initialUser));
  const [pending, setPending] = useState(false);

  useEffect(() => {
    // The old local-only version kept password hashes in this browser. They are not used any more.
    safeRemoveItem(ACCOUNTS_KEY);
    safeRemoveItem(SESSION_KEY);
  }, []);

  useEffect(() => {
    if (initialUser) return undefined;
    let cancelled = false;

    api
      .me()
      .then(({ user: current }) => {
        if (!cancelled) setUser(current);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, [initialUser]);

  const signUp = useCallback(async ({ email, password }) => {
    setPending(true);
    try {
      const { user: created } = await api.signUp({ email, password });
      setUser(created);
      return { ok: true };
    } catch (err) {
      return { ok: false, errors: errorsFrom(err) };
    } finally {
      setPending(false);
    }
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    setPending(true);
    try {
      const { user: account } = await api.signIn({ email, password });
      setUser(account);
      return { ok: true };
    } catch (err) {
      return { ok: false, errors: errorsFrom(err) };
    } finally {
      setPending(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    // Send unsaved edits before the session is ended, or they would be rejected.
    await waitForPendingSaves();
    try {
      await api.signOut();
    } catch {
      /* Even if the server cannot be reached, clear the signed-in view. */
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, checked, pending, signUp, signIn, signOut }),
    [user, checked, pending, signUp, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
