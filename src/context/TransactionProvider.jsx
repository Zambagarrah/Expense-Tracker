import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { TransactionContext } from './TransactionContext';
import { ACTIONS, transactionReducer } from '../store/transactionReducer';
import { createInitialState } from '../utils/storage';
import { SAVE_FLUSH_EVENT } from '../constants';

/** Quiet time after the last change before the state is sent to the server. */
const SAVE_DELAY_MS = 400;

/**
 * Holds one account's books in memory and saves the whole state to the server
 * shortly after each change. Saves run one at a time, in order, so an older
 * save can never land after a newer one.
 *
 * @param {object}   props.initialState  the state loaded from the server
 * @param {Function} props.onSave        (state, { keepalive }) => Promise
 */
export function TransactionProvider({ children, initialState, onSave }) {
  const [state, dispatch] = useReducer(
    transactionReducer,
    initialState,
    (init) => init ?? createInitialState(),
  );
  const [saveStatus, setSaveStatus] = useState('saved');

  const stateRef = useRef(state);
  const timerRef = useRef(null);
  const chainRef = useRef(Promise.resolve());
  const pendingSavesRef = useRef(0);
  const lastSaveOkRef = useRef(true);
  const onSaveRef = useRef(onSave);
  const skipFirstChange = useRef(true);

  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  const enqueueSave = useCallback((snapshot, options) => {
    const send = onSaveRef.current;
    if (!send) return Promise.resolve();

    pendingSavesRef.current += 1;
    setSaveStatus('saving');

    const next = chainRef.current
      .then(() => send(snapshot, options))
      .then(
        () => {
          lastSaveOkRef.current = true;
        },
        () => {
          lastSaveOkRef.current = false;
        },
      )
      .finally(() => {
        pendingSavesRef.current -= 1;
        if (pendingSavesRef.current === 0) {
          setSaveStatus(lastSaveOkRef.current ? 'saved' : 'error');
        }
      });

    chainRef.current = next;
    return next;
  }, []);

  /** Sends a waiting change right away instead of after the quiet period. */
  const flushPending = useCallback(
    (options) => {
      if (timerRef.current === null) return chainRef.current;
      clearTimeout(timerRef.current);
      timerRef.current = null;
      return enqueueSave(stateRef.current, options);
    },
    [enqueueSave],
  );

  // Every change starts (or restarts) the quiet period. The first render is the
  // loaded state itself, so it is not sent back to the server.
  useEffect(() => {
    stateRef.current = state;
    if (skipFirstChange.current) {
      skipFirstChange.current = false;
      return;
    }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      enqueueSave(stateRef.current);
    }, SAVE_DELAY_MS);
  }, [state, enqueueSave]);

  // Save before the page closes, and before this store unmounts (sign-out or account switch).
  useEffect(() => {
    const onPageHide = () => flushPending({ keepalive: true });
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      flushPending();
    };
  }, [flushPending]);

  // Sign-out asks for pending saves to go out first, then waits for them.
  useEffect(() => {
    const onFlushRequest = (event) => {
      const done = typeof event.detail === 'function' ? event.detail : null;
      Promise.resolve(flushPending()).finally(() => done?.());
    };
    window.addEventListener(SAVE_FLUSH_EVENT, onFlushRequest);
    return () => window.removeEventListener(SAVE_FLUSH_EVENT, onFlushRequest);
  }, [flushPending]);

  // Apply the theme through Bootstrap's native colour-mode attribute.
  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', state.theme);
    document.documentElement.style.colorScheme = state.theme;
  }, [state.theme]);

  const actions = useMemo(
    () => ({
      addTransaction: (tx) => dispatch({ type: ACTIONS.ADD_TRANSACTION, payload: tx }),
      addTransactions: (list) => dispatch({ type: ACTIONS.ADD_MANY, payload: list }),
      updateTransaction: (id, changes) => dispatch({ type: ACTIONS.UPDATE_TRANSACTION, payload: { id, changes } }),
      deleteTransaction: (id) => dispatch({ type: ACTIONS.DELETE_TRANSACTION, payload: id }),
      deleteTransactions: (ids) => dispatch({ type: ACTIONS.DELETE_MANY, payload: ids }),
      restoreTransactions: (list) => dispatch({ type: ACTIONS.RESTORE_TRANSACTIONS, payload: list }),
      addCategory: (category) => dispatch({ type: ACTIONS.ADD_CATEGORY, payload: category }),
      updateCategory: (id, changes) => dispatch({ type: ACTIONS.UPDATE_CATEGORY, payload: { id, changes } }),
      deleteCategory: (id) => dispatch({ type: ACTIONS.DELETE_CATEGORY, payload: id }),
      setBudget: (categoryId, amount) => dispatch({ type: ACTIONS.SET_BUDGET, payload: { categoryId, amount } }),
      removeBudget: (categoryId) => dispatch({ type: ACTIONS.REMOVE_BUDGET, payload: categoryId }),
      addBill: (bill) => dispatch({ type: ACTIONS.ADD_BILL, payload: bill }),
      updateBill: (id, changes) => dispatch({ type: ACTIONS.UPDATE_BILL, payload: { id, changes } }),
      deleteBill: (id) => dispatch({ type: ACTIONS.DELETE_BILL, payload: id }),
      setBillAmount: (month, billId, amount) =>
        dispatch({ type: ACTIONS.SET_BILL_AMOUNT, payload: { month, billId, amount } }),
      payBill: (month, billId, date) => dispatch({ type: ACTIONS.PAY_BILL, payload: { month, billId, date } }),
      unpayBill: (month, billId) => dispatch({ type: ACTIONS.UNPAY_BILL, payload: { month, billId } }),
      skipBill: (month, billId) => dispatch({ type: ACTIONS.SKIP_BILL, payload: { month, billId } }),
      resetBill: (month, billId) => dispatch({ type: ACTIONS.RESET_BILL, payload: { month, billId } }),
      updateSettings: (settings) => dispatch({ type: ACTIONS.UPDATE_SETTINGS, payload: settings }),
      setTheme: (theme) => dispatch({ type: ACTIONS.SET_THEME, payload: theme }),
      toggleTheme: () => dispatch({ type: ACTIONS.TOGGLE_THEME }),
      replaceState: (payload) => dispatch({ type: ACTIONS.REPLACE_STATE, payload }),
      resetState: () => dispatch({ type: ACTIONS.RESET_STATE }),
    }),
    [],
  );

  const categoryMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c])),
    [state.categories],
  );

  const getCategory = useCallback(
    (id) => categoryMap.get(id) ?? { id, name: 'Uncategorised', color: '#adb5bd', icon: 'bi-tag' },
    [categoryMap],
  );

  const value = useMemo(
    () => ({ ...state, ...actions, categoryMap, getCategory, saveStatus }),
    [state, actions, categoryMap, getCategory, saveStatus],
  );

  return <TransactionContext.Provider value={value}>{children}</TransactionContext.Provider>;
}

export default TransactionProvider;
