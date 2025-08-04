import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { AppProvider } from '@shopify/polaris';
import { Provider as AppBridgeProvider } from '@shopify/app-bridge-react';
import { Toaster } from 'react-hot-toast';
import App from './App';
import enTranslations from '@shopify/polaris/locales/en.json';
import '@shopify/polaris/build/esm/styles.css';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

// Get host from URL params for App Bridge
const urlParams = new URLSearchParams(window.location.search);
const host = urlParams.get('host') || process.env.REACT_APP_HOST;

const config = {
  apiKey: process.env.REACT_APP_SHOPIFY_API_KEY!,
  host: host!,
  forceRedirect: true,
};

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <AppBridgeProvider config={config}>
        <AppProvider i18n={enTranslations}>
          <QueryClientProvider client={queryClient}>
            <App />
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
              }}
            />
          </QueryClientProvider>
        </AppProvider>
      </AppBridgeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
