import { NavBar } from './components/layout/NavBar';
import { NAV_ITEMS } from './constants';
import { useAuth } from './hooks/useAuth';
import { useTransactions } from './hooks/useTransactions';
import { useHashRoute } from './hooks/useHashRoute';
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { TransactionsView } from './views/TransactionsView';
import { BillsView } from './views/BillsView';
import { BudgetsView } from './views/BudgetsView';
import { SettingsView } from './views/SettingsView';

const ROUTES = NAV_ITEMS.map((item) => item.id);

const VIEWS = {
  dashboard: DashboardView,
  transactions: TransactionsView,
  bills: BillsView,
  budgets: BudgetsView,
  settings: SettingsView,
};

export function App() {
  const { user, checked } = useAuth();
  const { saveStatus } = useTransactions();
  const [route, navigate] = useHashRoute(ROUTES, 'dashboard');
  const View = VIEWS[route] ?? DashboardView;

  if (!checked) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-body-tertiary">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading</span>
        </div>
      </div>
    );
  }

  if (!user) return <AuthView />;

  return (
    <div className="min-vh-100 d-flex flex-column bg-body-tertiary">
      <NavBar route={route} onNavigate={navigate} />

      {saveStatus === 'error' && (
        <div className="alert alert-warning py-2 small mb-0 rounded-0 text-center" role="alert">
          Couldn’t save your latest changes. They will be saved with your next change.
        </div>
      )}

      <main className="container flex-grow-1 py-4">
        <View onNavigate={navigate} />
      </main>

      <footer className="border-top py-3 bg-body">
        <div className="container d-flex flex-wrap justify-content-between gap-2 small text-body-secondary">
          <span>Expense Tracker · saved to your account</span>
          <span>
            <i className="bi bi-shield-lock me-1" aria-hidden="true" />
            Private to you
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
