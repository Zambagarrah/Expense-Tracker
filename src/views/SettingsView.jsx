import { useEffect, useState } from 'react';
import { CURRENCIES } from '../constants';
import { useTransactions } from '../hooks/useTransactions';
import { useToast } from '../hooks/useToast';
import { CategoryManager } from '../components/settings/CategoryManager';
import { DataManager } from '../components/settings/DataManager';
import { formatCurrency } from '../utils/format';
import { validateAmountField } from '../utils/validation';

export function SettingsView() {
  const { settings, updateSettings, theme, setTheme, transactions } = useTransactions();
  const toast = useToast();

  const [balance, setBalance] = useState(String(settings.initialBalance ?? 0));
  const [goal, setGoal] = useState(String(settings.monthlyIncomeGoal ?? 0));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setBalance(String(settings.initialBalance ?? 0));
    setGoal(String(settings.monthlyIncomeGoal ?? 0));
  }, [settings.initialBalance, settings.monthlyIncomeGoal]);

  const handleSavePreferences = (event) => {
    event.preventDefault();
    const balanceError = validateAmountField(balance);
    const goalError = validateAmountField(goal);
    if (balanceError || goalError) {
      setErrors({ balance: balanceError, goal: goalError });
      return;
    }
    updateSettings({ initialBalance: Number(balance), monthlyIncomeGoal: Number(goal) });
    setErrors({});
    toast.success('Preferences saved.');
  };

  return (
    <div>
      <div className="mb-3">
        <h2 className="h4 mb-1">Settings</h2>
        <p className="text-body-secondary small mb-0">
          {transactions.length} transaction(s) saved to your account.
        </p>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-6">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent">
              <h3 className="h6 mb-0">Preferences</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSavePreferences} noValidate>
                <div className="mb-3">
                  <label className="form-label" htmlFor="setting-currency">
                    Currency
                  </label>
                  <select
                    id="setting-currency"
                    className="form-select"
                    value={settings.currency}
                    onChange={(event) => {
                      updateSettings({ currency: event.target.value });
                      toast.info(`Now showing amounts in ${event.target.value}.`);
                    }}
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency.code} value={currency.code}>
                        {currency.code} — {currency.label}
                      </option>
                    ))}
                  </select>
                  <div className="form-text">Example: {formatCurrency(1234.5, settings.currency)}</div>
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="setting-balance">
                    Opening balance
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">{settings.currency}</span>
                    <input
                      id="setting-balance"
                      type="number"
                      step="0.01"
                      min="0"
                      className={`form-control ${errors.balance ? 'is-invalid' : ''}`}
                      value={balance}
                      onChange={(event) => setBalance(event.target.value)}
                    />
                    {errors.balance ? <div className="invalid-feedback">{errors.balance}</div> : null}
                  </div>
                  <div className="form-text">Added to your net total to produce the current balance.</div>
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="setting-goal">
                    Monthly income goal <span className="text-body-secondary">(optional)</span>
                  </label>
                  <div className="input-group">
                    <span className="input-group-text">{settings.currency}</span>
                    <input
                      id="setting-goal"
                      type="number"
                      step="0.01"
                      min="0"
                      className={`form-control ${errors.goal ? 'is-invalid' : ''}`}
                      value={goal}
                      onChange={(event) => setGoal(event.target.value)}
                    />
                    {errors.goal ? <div className="invalid-feedback">{errors.goal}</div> : null}
                  </div>
                </div>

                <div className="mb-3">
                  <span className="form-label d-block">Appearance</span>
                  <div className="btn-group" role="group" aria-label="Theme">
                    {[
                      { id: 'light', label: 'Light', icon: 'bi-sun' },
                      { id: 'dark', label: 'Dark', icon: 'bi-moon-stars' },
                    ].map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className={`btn ${theme === option.id ? 'btn-primary' : 'btn-outline-secondary'}`}
                        aria-pressed={theme === option.id}
                        onClick={() => setTheme(option.id)}
                      >
                        <i className={`bi ${option.icon} me-1`} aria-hidden="true" />
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary">
                  <i className="bi bi-check-lg me-1" aria-hidden="true" />
                  Save preferences
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <DataManager />
        </div>

        <div className="col-12">
          <CategoryManager />
        </div>
      </div>
    </div>
  );
}

export default SettingsView;
