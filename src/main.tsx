import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import ErrorBoundary from './ui/error_boundary';
import { ToastContainer } from './ui/toast';
import { initTheme } from './utils/theme';
import { queryClient } from './app/query_client';
import { restoreSession } from './auth';
import { googleAuthConfigQuery } from './features/auth/google_auth';
import { loadGoogleIdentityScript } from './features/auth/google_sign_in_button';
import App from './app';
import { startPwa } from './pwa/runtime';
import PwaStatus from './pwa/pwa_status';

import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

startPwa();
initTheme();
if (['/', '/login', '/signup', '/connect-google'].includes(window.location.pathname)) {
  void queryClient.prefetchQuery(googleAuthConfigQuery);
  void loadGoogleIdentityScript().catch(() => { /* The mounted button handles errors and retries. */ });
}
void restoreSession();

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ToastContainer />
          <PwaStatus />
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
);
