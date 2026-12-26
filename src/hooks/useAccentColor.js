import { useCallback } from 'react';
import { useTransactions } from './useTransactions';
import { adaptAccent } from '../utils/color';

/**
 * Returns a theme-aware mapper for category colours, so accents stay visible
 * in both light and dark mode.
 */
export function useAccentColor() {
  const { theme } = useTransactions();
  return useCallback((color) => adaptAccent(color, theme), [theme]);
}

export default useAccentColor;
