import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsAdapter } from 'nuqs/adapters/react';
import { enableHistorySync } from 'nuqs/adapters/react';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/fraunces';
import '~/web/styles.css';
import App from '~/web/App';

// Let nuqs react to programmatic path+query navigation from our small router.
enableHistorySync();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NuqsAdapter>
      <App />
    </NuqsAdapter>
  </StrictMode>,
);
