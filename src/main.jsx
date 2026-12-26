import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { initPwaManager } from './utils/pwaManager';
import { hydrateStorage } from './services/schoolStorage';
import { hasSavedSession, resumeSession } from './services/cloudSession';
import { leaveIfNothingSaved } from './moved';

// Apply saved PLP-SMS-style font size preference before first paint
try {
  const size = localStorage.getItem('rsr_font_size') || 'md';
  const map = { sm: '14.5px', md: '16px', lg: '17.5px' };
  if (map[size]) document.documentElement.style.fontSize = map[size];
} catch {
  // ignore
}

// Initialize global PWA install prompt capture & auto-update checker before React mounts
initPwaManager();

async function boot() {
  if (await leaveIfNothingSaved()) return;
  let signedIn = false;
  try {
    await hydrateStorage();
    signedIn = await hasSavedSession();
  } catch (err) {
    console.error('Local storage is unavailable:', err);
  }
  if (signedIn) resumeSession().catch(err => console.error('Could not resume the session:', err));
  else localStorage.removeItem('rsr_current_user');

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

boot();
