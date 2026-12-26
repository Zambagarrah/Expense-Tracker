import { useContext } from 'react';
import { TransactionContext } from '../context/TransactionContext';

/** Access the global expense-tracker store. */
export function useTransactions() {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error('useTransactions must be used inside a <TransactionProvider>.');
  }
  return context;
}

export default useTransactions;
