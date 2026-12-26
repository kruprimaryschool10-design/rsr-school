// Official PWA Install & Auto-Update Manager for R.S.R General Education School
// - Captures `beforeinstallprompt` globally BEFORE React mounts so 1-click install always works
// - Listens to `appinstalled` & standalone display-mode changes
// - Periodically & on-foreground checks Service Worker for new deployments so Browser + Shortcut App
//   always run the exact same official latest version.

let deferredInstallPrompt = null;
const installListeners = new Set();
const updateListeners = new Set();
let updateAvailable = false;
let registrationRef = null;
let initialized = false;
let refreshingForUpdate = false;

export function isRunningStandalone() {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches ||
      window.navigator.standalone === true
    );
  } catch {
    return false;
  }
}

export function detectDevicePlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  if (/iphone|ipad|ipod/.test(ua) || isIPadOS) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

export function getInstallState() {
  return {
    canPrompt: Boolean(deferredInstallPrompt),
    isInstalled: isRunningStandalone(),
    platform: detectDevicePlatform()
  };
}

function emitInstallState() {
  const state = getInstallState();
  installListeners.forEach(cb => {
    try { cb(state); } catch { /* ignore */ }
  });
}

function emitUpdateState() {
  updateListeners.forEach(cb => {
    try { cb(updateAvailable); } catch { /* ignore */ }
  });
}

export function subscribeInstallState(cb) {
  installListeners.add(cb);
  cb(getInstallState());
  return () => installListeners.delete(cb);
}

export function subscribeAppUpdate(cb) {
  updateListeners.add(cb);
  cb(updateAvailable);
  return () => updateListeners.delete(cb);
}

export async function triggerNativeInstall() {
  if (!deferredInstallPrompt) return { outcome: 'unavailable' };
  try {
    deferredInstallPrompt.prompt();
    const result = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    emitInstallState();
    return result || { outcome: 'dismissed' };
  } catch (err) {
    console.warn('Install prompt failed:', err);
    deferredInstallPrompt = null;
    emitInstallState();
    return { outcome: 'error' };
  }
}

export function applyPendingAppUpdate() {
  if (registrationRef && registrationRef.waiting) {
    try {
      registrationRef.waiting.postMessage({ type: 'SKIP_WAITING' });
      return;
    } catch { /* fallback below */ }
  }
  window.location.reload();
}

export function initPwaManager() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // 1. Capture native install event globally
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    emitInstallState();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    emitInstallState();
  });

  // 2. Service Worker auto-update checker (Browser + installed Shortcut stay identical!)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshingForUpdate) return;
      refreshingForUpdate = true;
      window.location.reload();
    });

    const checkUpdate = () => {
      if (registrationRef) {
        registrationRef.update().catch(() => {});
      } else {
        navigator.serviceWorker.getRegistrations().then(regs => {
          regs.forEach(r => r.update().catch(() => {}));
        }).catch(() => {});
      }
    };

    navigator.serviceWorker.ready.then(reg => {
      registrationRef = reg;

      if (reg.waiting && navigator.serviceWorker.controller) {
        updateAvailable = true;
        emitUpdateState();
      }

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            updateAvailable = true;
            emitUpdateState();
          }
        });
      });

      // Check immediately on launch
      checkUpdate();
    }).catch(() => {});

    // Check whenever app/tab comes back to foreground & every 5 minutes
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') checkUpdate();
    });
    window.addEventListener('online', checkUpdate);
    setInterval(checkUpdate, 5 * 60 * 1000);
  }
}
