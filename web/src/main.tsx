import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';

// Remember whether the last input was a tap/click or a key, so focus rings show for the keyboard only.
const root = document.documentElement;
addEventListener('pointerdown', () => { root.dataset.input = 'pointer'; }, true);
addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) root.dataset.input = 'keyboard'; }, true);

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
