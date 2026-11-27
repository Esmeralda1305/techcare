import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { syncNow } from './lib/app.ts';
import { registerServiceWorker } from './lib/pwa.ts';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);
void registerServiceWorker(() => void syncNow());
