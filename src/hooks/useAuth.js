import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

/** Access the signed-in account and the auth actions. */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>.');
  }
  return context;
}

export default useAuth;
