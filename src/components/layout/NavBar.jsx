import { useMemo } from 'react';
import { Dropdown } from 'react-bootstrap';
import { NAV_ITEMS } from '../../constants';
import { useAuth } from '../../hooks/useAuth';
import { useTransactions } from '../../hooks/useTransactions';
import { summarize } from '../../utils/analytics';
import { formatCurrency } from '../../utils/format';

/** Top navigation with live balance, account menu and theme switch. */
export function NavBar({ route, onNavigate }) {
  const { transactions, settings, theme, toggleTheme } = useTransactions();
  const { user, signOut } = useAuth();
  const totals = useMemo(
    () => summarize(transactions, settings.initialBalance),
    [transactions, settings.initialBalance],
  );

  return (
    <nav className="navbar navbar-expand-lg bg-body-tertiary border-bottom sticky-top">
      <div className="container">
        <span className="navbar-brand fw-bold d-flex align-items-center gap-2 mb-0">
          <span className="brand-mark" aria-hidden="true">
            <i className="bi bi-wallet2" />
          </span>
          Expense Tracker
        </span>

        <div className="d-flex align-items-center gap-2 order-lg-last">
          <span className="text-nowrap small d-none d-sm-inline balance-chip">
            <span className="text-body-secondary me-1">Balance</span>
            <strong className={totals.balance >= 0 ? 'text-success' : 'text-danger'}>
              {formatCurrency(totals.balance, settings.currency)}
            </strong>
          </span>
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun'}`} aria-hidden="true" />
          </button>

          <Dropdown align="end">
            <Dropdown.Toggle variant="outline-secondary" size="sm" id="account-menu" aria-label="Account menu">
              <i className="bi bi-person-circle" aria-hidden="true" />
            </Dropdown.Toggle>
            <Dropdown.Menu style={{ minWidth: '15rem' }}>
              <Dropdown.ItemText className="small">
                <span className="text-body-secondary d-block">Signed in as</span>
                <strong className="text-break">{user?.email}</strong>
              </Dropdown.ItemText>
              <Dropdown.Divider />
              <Dropdown.Item onClick={signOut}>
                <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                Sign out
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>

        <ul className="nav nav-pills flex-row gap-1 ms-lg-3 me-auto py-2 py-lg-0">
          {NAV_ITEMS.map((item) => (
            <li key={item.id} className="nav-item">
              <button
                type="button"
                className={`nav-link px-3 ${route === item.id ? 'active' : 'text-body'}`}
                aria-current={route === item.id ? 'page' : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <i className={`bi ${item.icon} me-1`} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

export default NavBar;
