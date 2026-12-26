import { useState } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useTransactions } from '../hooks/useTransactions';
import { validateCredentials } from '../utils/validation';

const EMPTY_FORM = { email: '', password: '', confirm: '' };

/** Sign-in / sign-up gate. Email and password only - nothing else is asked. */
export function AuthView() {
  const { signIn, signUp, pending } = useAuth();
  const { theme, toggleTheme } = useTransactions();
  const toast = useToast();

  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const isSignUp = mode === 'signup';

  const switchMode = (next) => {
    setMode(next);
    setErrors({});
    setForm((current) => ({ ...current, password: '', confirm: '' }));
  };

  const setField = (field) => (event) => {
    const { value } = event.target;
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const { valid, errors: fieldErrors } = validateCredentials(form, { requireConfirm: isSignUp });
    if (!valid) {
      setErrors(fieldErrors);
      return;
    }

    const credentials = { email: form.email, password: form.password };
    const result = isSignUp ? await signUp(credentials) : await signIn(credentials);

    if (!result.ok) {
      setErrors(result.errors ?? {});
      return;
    }
    setForm(EMPTY_FORM);
    toast.success(isSignUp ? 'Account created. Welcome aboard.' : 'Welcome back.');
  };

  return (
    <div className="min-vh-100 d-flex flex-column auth-shell">
      <div className="container d-flex justify-content-end pt-3">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun'}`} aria-hidden="true" />
        </button>
      </div>

      <main className="container flex-grow-1 d-flex align-items-center py-4">
        <div className="row w-100 g-4 align-items-center justify-content-center">
          <div className="col-lg-6 d-none d-lg-flex">
            <aside className="auth-brand" aria-label="About Expense Tracker">
              <div>
                <span
                  className="badge mb-4 px-3 py-2"
                  style={{ background: 'rgb(255 255 255 / 0.18)', color: '#fff' }}
                >
                  Personal finance, simplified
                </span>
                <h2 className="fw-bold mb-3" style={{ fontSize: '2.4rem', lineHeight: 1.12 }}>
                  See where your money really goes.
                </h2>
                <p className="mb-0" style={{ maxWidth: '26rem', opacity: 0.85 }}>
                  Track every income and expense, plan the month ahead, and never miss a bill.
                </p>
              </div>
              <ul className="list-unstyled d-flex flex-column gap-4 mb-0">
                <li className="auth-feature">
                  <span className="auth-feature-icon" aria-hidden="true">
                    <i className="bi bi-graph-up-arrow" />
                  </span>
                  <span>
                    <strong className="d-block">Live balance</strong>
                    <span className="small" style={{ opacity: 0.8 }}>
                      Income, spending and savings in one view.
                    </span>
                  </span>
                </li>
                <li className="auth-feature">
                  <span className="auth-feature-icon" aria-hidden="true">
                    <i className="bi bi-piggy-bank" />
                  </span>
                  <span>
                    <strong className="d-block">Budgets that keep you on track</strong>
                    <span className="small" style={{ opacity: 0.8 }}>
                      Set a monthly limit per category and watch it fill.
                    </span>
                  </span>
                </li>
                <li className="auth-feature">
                  <span className="auth-feature-icon" aria-hidden="true">
                    <i className="bi bi-calendar-check" />
                  </span>
                  <span>
                    <strong className="d-block">Bills, planned month by month</strong>
                    <span className="small" style={{ opacity: 0.8 }}>
                      Mark bills paid and keep recurring costs visible.
                    </span>
                  </span>
                </li>
              </ul>
            </aside>
          </div>
          <div className="col-12 col-md-9 col-lg-5 mx-auto d-flex">
        <div className="card shadow-sm border-0 w-100 auth-card">
          <div className="card-body p-4">
            <div className="text-center mb-4">
              <h1 className="h4 fw-bold d-flex align-items-center justify-content-center gap-2 mb-1">
                <span className="brand-mark" aria-hidden="true">
                  <i className="bi bi-wallet2" />
                </span>
                Expense Tracker
              </h1>
              <p className="text-body-secondary small mb-0">
                {isSignUp ? 'Create an account to keep your books separate.' : 'Sign in to your books.'}
              </p>
            </div>

            <Form onSubmit={handleSubmit} noValidate>
              <Form.Group className="mb-3" controlId="auth-email">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  value={form.email}
                  onChange={setField('email')}
                  isInvalid={Boolean(errors.email)}
                  autoComplete="username"
                  placeholder="you@example.com"
                  autoFocus
                />
                <Form.Control.Feedback type="invalid">{errors.email}</Form.Control.Feedback>
              </Form.Group>

              <Form.Group className="mb-3" controlId="auth-password">
                <Form.Label>Password</Form.Label>
                <div className="input-group has-validation">
                  <Form.Control
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={setField('password')}
                    isInvalid={Boolean(errors.password)}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                  </button>
                  <Form.Control.Feedback type="invalid">{errors.password}</Form.Control.Feedback>
                </div>
              </Form.Group>

              {isSignUp && (
                <Form.Group className="mb-3" controlId="auth-confirm">
                  <Form.Label>Confirm password</Form.Label>
                  <Form.Control
                    type={showPassword ? 'text' : 'password'}
                    value={form.confirm}
                    onChange={setField('confirm')}
                    isInvalid={Boolean(errors.confirm)}
                    autoComplete="new-password"
                    placeholder="Type it once more"
                  />
                  <Form.Control.Feedback type="invalid">{errors.confirm}</Form.Control.Feedback>
                </Form.Group>
              )}

              {errors.form && (
                <Alert variant="danger" className="py-2 small" role="alert">
                  {errors.form}
                </Alert>
              )}

              <Button type="submit" variant="primary" className="w-100 mt-2" disabled={pending}>
                {pending && <Spinner as="span" animation="border" size="sm" className="me-2" />}
                {isSignUp ? 'Create account' : 'Sign in'}
              </Button>
            </Form>

            <p className="text-center small mt-4 mb-0">
              <span className="text-body-secondary me-1">
                {isSignUp ? 'Already have an account?' : 'New here?'}
              </span>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 align-baseline"
                onClick={() => switchMode(isSignUp ? 'signin' : 'signup')}
              >
                {isSignUp ? 'Sign in instead' : 'Create an account'}
              </button>
            </p>

            <p className="text-body-secondary small text-center mt-3 mb-0">
              <i className="bi bi-shield-lock me-1" aria-hidden="true" />
              Your books are saved to your account, so you can sign in from any device. A forgotten
              password cannot be recovered.
            </p>
          </div>
        </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AuthView;
