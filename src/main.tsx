import { createRoot } from 'react-dom/client';
import { api, refresh, startSync } from './api';
import './theme.css';
import App from './App';

// API mode: reload the signed-in user's data from the server, then push screen edits back to it.
if (api.on) { startSync(); refresh().catch((e) => console.warn('refresh failed', e?.message)); }
createRoot(document.getElementById('root')!).render(<App />);
