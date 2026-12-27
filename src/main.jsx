import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AccountScope } from './context/AccountScope.jsx';
import { AuthProvider } from './context/AuthProvider.jsx';
import { ToastProvider } from './components/ui/ToastProvider.jsx';
import { ErrorBoundary } from './components/ui/ErrorBoundary.jsx';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/fraunces';
// Order matters: tokens and overrides must come after Bootstrap.
import './styles/tokens.css';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <AccountScope>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AccountScope>
      </AuthProvider>
    </ErrorBoundary>
  </StrictMode>,
);
