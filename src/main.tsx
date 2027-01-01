import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';

// Defensive recovery if a stale PWA Service Worker served index.html for sandbox.html
if (
  window.location.pathname.includes('sandbox') &&
  !sessionStorage.getItem('sandbox_sw_reload')
) {
  sessionStorage.setItem('sandbox_sw_reload', '1');
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .finally(() => window.location.reload());
  } else {
    window.location.reload();
  }
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
