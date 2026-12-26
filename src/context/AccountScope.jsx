import { useEffect, useState } from 'react';
import { TransactionProvider } from './TransactionProvider';
import { useAuth } from '../hooks/useAuth';
import { api } from '../api/client';
import {
  createInitialState,
  forgetLegacyLocalData,
  readLegacyLocalState,
  sanitizeState,
} from '../utils/storage';

function Gate({ message, onRetry }) {
  return (
    <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center gap-3 bg-body-tertiary">
      {onRetry ? (
        <>
          <p className="text-danger mb-0">{message}</p>
          <button type="button" className="btn btn-outline-primary btn-sm" onClick={onRetry}>
            Try again
          </button>
        </>
      ) : (
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">{message}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Loads the signed-in account's books from the server, then mounts the store.
 * The key prop remounts everything when the account changes, so one user's
 * books can never be shown to another.
 */
function AccountData({ children }) {
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoaded(null);
    setError('');

    const load = async () => {
      try {
        const { state } = await api.getState();
        if (cancelled) return;

        if (state) {
          setLoaded(sanitizeState(state));
          return;
        }

        // First time this account is used: bring over books saved by the old local-only version, if any.
        const legacy = readLegacyLocalState();
        const initial = legacy ? legacy.state : createInitialState();
        if (legacy) {
          await api.saveState(initial);
          if (cancelled) return;
          // Only remove the local copy once the server has it.
          forgetLegacyLocalData(legacy.key);
        }
        setLoaded(initial);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load your data.');
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (error) {
    return <Gate message={error} onRetry={() => setAttempt((n) => n + 1)} />;
  }
  if (!loaded) {
    return <Gate message="Loading your books" />;
  }

  return (
    <TransactionProvider initialState={loaded} onSave={api.saveState}>
      {children}
    </TransactionProvider>
  );
}

export function AccountScope({ children }) {
  const { user } = useAuth();

  if (!user) {
    // Sign-in screens still use the store for the theme toggle. Nothing is saved while signed out.
    return <TransactionProvider initialState={createInitialState()}>{children}</TransactionProvider>;
  }

  return <AccountData key={user.id}>{children}</AccountData>;
}

export default AccountScope;
