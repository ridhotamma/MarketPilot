import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsAdapter, enableHistorySync } from 'nuqs/adapters/react';
import { QueryClientProvider } from '@tanstack/react-query';
import '@fontsource-variable/figtree';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import App from '~/web/app/App';
import { createQueryClient } from '~/web/app/query-client';

// Let nuqs react to programmatic path+query navigation from our small router.
enableHistorySync();

const queryClient = createQueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <NuqsAdapter>
        <App />
      </NuqsAdapter>
    </QueryClientProvider>
  </StrictMode>,
);
