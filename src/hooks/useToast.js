import { useContext } from 'react';
import { ToastContext } from '../context/ToastContext';

/** Push toast notifications: toast.success('Saved'), toast.error(...), etc. */
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used inside a <ToastProvider>.');
  }
  return context;
}

export default useToast;
