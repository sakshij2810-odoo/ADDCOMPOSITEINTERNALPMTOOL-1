import { Provider } from "react-redux"
import ReactDOM from 'react-dom/client';
import { Suspense, StrictMode } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

import App from './app';
import { appStore } from './redux';
import { AppConfigurationProvider } from "./providers";
import { AppHeader } from "./mui-components/AppHeader/AppHeader";

// ----------------------------------------------------------------------

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

// Note: StrictMode disabled to prevent duplicate OAuth callback processing
// StrictMode intentionally mounts components twice in development to detect issues
// This causes problems with OAuth single-use authorization codes
root.render(
  <HelmetProvider>
    <Provider store={appStore}>
      <BrowserRouter>
        <AppConfigurationProvider>
          <Suspense fallback={<div>Loading...</div>}>
            <AppHeader />
            <App />
          </Suspense>
        </AppConfigurationProvider>
      </BrowserRouter>
    </Provider>
  </HelmetProvider>
);
