import { useEffect, useState } from 'react';

/**
 * RSR Shared GPS / Location Manager
 * - Single reference-counted watchPosition listener across the app
 * - Tracks browser permission state ('prompt' | 'granted' | 'denied' | 'unsupported' | 'unknown')
 * - Detects insecure HTTP context (browsers block geolocation on non-HTTPS origins except localhost)
 * - Auto-refreshes when returning to foreground (visibilitychange / focus)
 * - Clears stale coordinates when permission is revoked or device GPS is turned off
 * - Two-stage acquisition (high-accuracy GPS first, fallback network/cell fix on timeout)
 */

export const GPS_FRESH_MS = 120_000; // 2 minutes max age for valid attendance check-in

let state = {
  supported: typeof navigator !== 'undefined' && Boolean(navigator.geolocation),
  secureContext: typeof window !== 'undefined' ? Boolean(window.isSecureContext) : true,
  permission: 'unknown', // 'unknown' | 'prompt' | 'granted' | 'denied' | 'unsupported'
  loading: false,
  lat: null,
  lng: null,
  accuracy: null,
  updatedAt: 0,
  error: '',
  errorCode: '' // '' | 'insecure' | 'unsupported' | 'denied' | 'unavailable' | 'timeout'
};

const listeners = new Set();
let watchId = null;
let watchConsumerCount = 0;
let permissionListenerAttached = false;
let lifecycleListenersAttached = false;
let inFlightPromise = null;

function emit() {
  const snapshot = { ...state };
  listeners.forEach(fn => fn(snapshot));
}

function setState(patch) {
  state = { ...state, ...patch };
  emit();
}

export function detectGpsDevice() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

export function getGpsErrorMessage(code) {
  switch (code) {
    case 'insecure':
      return 'Browser តម្រូវឱ្យប្រើ HTTPS ដើម្បីចាប់ទីតាំង GPS';
    case 'unsupported':
      return 'ឧបករណ៍ ឬ Browser នេះមិនគាំទ្រ GPS ទេ';
    case 'denied':
      return 'សូមអនុញ្ញាតឱ្យ Browser ចូលប្រើទីតាំង (Location Permission)';
    case 'unavailable':
      return 'សូមបើក GPS / Location លើឧបករណ៍របស់អ្នកជាមុនសិន';
    case 'timeout':
      return 'ការស្វែងរកទីតាំង GPS ចំណាយពេលយូរពេក — សូមសាកល្បងនៅកន្លែងមានសញ្ញា';
    default:
      return '';
  }
}

export function isGpsSnapshotStale(snap, maxAgeMs = GPS_FRESH_MS) {
  if (!snap || snap.lat === null || snap.lng === null || !snap.updatedAt) return true;
  return Date.now() - snap.updatedAt > maxAgeMs;
}

export function getGpsAccuracyQuality(accuracy, radius = 200) {
  if (accuracy === null || accuracy === undefined || !Number.isFinite(Number(accuracy))) return 'unknown';
  const acc = Number(accuracy);
  if (acc <= 60) return 'good';
  if (acc <= Math.max(200, radius)) return 'fair';
  return 'poor';
}

function checkEnvironment() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    setState({
      supported: false,
      permission: 'unsupported',
      loading: false,
      errorCode: 'unsupported',
      error: getGpsErrorMessage('unsupported')
    });
    return false;
  }
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    setState({
      supported: true,
      secureContext: false,
      loading: false,
      errorCode: 'insecure',
      error: getGpsErrorMessage('insecure')
    });
    return false;
  }
  return true;
}

function applyPosition(pos) {
  setState({
    loading: false,
    permission: 'granted',
    lat: Number(pos.coords.latitude.toFixed(6)),
    lng: Number(pos.coords.longitude.toFixed(6)),
    accuracy: Math.round(pos.coords.accuracy || 0),
    updatedAt: Date.now(),
    error: '',
    errorCode: ''
  });
}

function applyGeoError(err, clearCoords = false) {
  const code =
    err?.code === 1
      ? 'denied'
      : err?.code === 3
        ? 'timeout'
        : 'unavailable';

  const shouldClear =
    clearCoords ||
    code === 'denied' ||
    code === 'unavailable' ||
    (code === 'timeout' && isGpsSnapshotStale(state));

  setState({
    loading: false,
    ...(code === 'denied' ? { permission: 'denied' } : {}),
    ...(shouldClear ? { lat: null, lng: null, accuracy: null, updatedAt: 0 } : {}),
    errorCode: code,
    error: getGpsErrorMessage(code)
  });
}

export async function queryGpsPermission() {
  if (!checkEnvironment()) return state.permission;
  if (!navigator.permissions || typeof navigator.permissions.query !== 'function') {
    return state.permission;
  }
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    setState({
      permission: status.state,
      ...(status.state === 'denied'
        ? { lat: null, lng: null, accuracy: null, updatedAt: 0, errorCode: 'denied', error: getGpsErrorMessage('denied') }
        : {})
    });
    if (!permissionListenerAttached) {
      permissionListenerAttached = true;
      status.onchange = () => {
        const next = status.state;
        setState({
          permission: next,
          ...(next === 'denied'
            ? { lat: null, lng: null, accuracy: null, updatedAt: 0, errorCode: 'denied', error: getGpsErrorMessage('denied') }
            : next === 'granted'
              ? { errorCode: '', error: '' }
              : {})
        });
        if (next === 'granted') {
          requestGpsLocation({ forceFresh: true });
          if (watchConsumerCount > 0) startWatchInternal();
        } else if (next === 'denied') {
          stopWatchInternal();
        }
      };
    }
    return status.state;
  } catch {
    return state.permission;
  }
}

export function requestGpsLocation({ forceFresh = false } = {}) {
  if (!checkEnvironment()) {
    return Promise.resolve({ ok: false, ...state });
  }
  if (!forceFresh && !isGpsSnapshotStale(state) && state.lat !== null) {
    return Promise.resolve({ ok: true, ...state });
  }
  if (inFlightPromise) return inFlightPromise;

  setState({ loading: true, error: '', errorCode: '' });

  inFlightPromise = new Promise(resolve => {
    const finishOk = pos => {
      applyPosition(pos);
      inFlightPromise = null;
      resolve({ ok: true, ...state });
    };
    const finishErr = err => {
      applyGeoError(err);
      inFlightPromise = null;
      resolve({ ok: false, ...state });
    };

    // Stage 1: Accurate hardware GPS (no stale cache)
    navigator.geolocation.getCurrentPosition(
      finishOk,
      err => {
        // Only fall back to coarse network location when Stage 1 times out (indoor classrooms)
        if (err?.code === 3) {
          navigator.geolocation.getCurrentPosition(
            finishOk,
            err2 => finishErr(err2),
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 10000 }
          );
          return;
        }
        finishErr(err);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  });

  return inFlightPromise;
}

function startWatchInternal() {
  if (!checkEnvironment() || watchId !== null) return;
  try {
    watchId = navigator.geolocation.watchPosition(
      pos => applyPosition(pos),
      err => {
        // Never swallow errors silently — if user toggles off GPS or revokes permission, update UI & clear stale coords
        if (err?.code === 1 || err?.code === 2) {
          applyGeoError(err, true);
          if (err?.code === 1) stopWatchInternal();
        } else if (isGpsSnapshotStale(state)) {
          applyGeoError(err, false);
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  } catch {
    watchId = null;
  }
}

function stopWatchInternal() {
  if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
    try {
      navigator.geolocation.clearWatch(watchId);
    } catch {
      // ignore
    }
  }
  watchId = null;
}

function attachLifecycleListeners() {
  if (lifecycleListenersAttached || typeof window === 'undefined') return;
  lifecycleListenersAttached = true;
  const onResume = () => {
    if (document.visibilityState === 'hidden') return;
    queryGpsPermission().then(perm => {
      if (perm === 'granted' && (watchConsumerCount > 0 || isGpsSnapshotStale(state, 60_000))) {
        requestGpsLocation({ forceFresh: true });
      }
    });
  };
  document.addEventListener('visibilitychange', onResume);
  window.addEventListener('focus', onResume);
}

/**
 * React hook subscribed to the shared RSR GPS manager.
 * Pass `autoWatch: true` on views that display live distance/map (e.g., Attendance self check-in).
 */
export function useGpsLocation({ autoWatch = false, autoInitIfGranted = true } = {}) {
  const [snap, setSnap] = useState(() => ({ ...state }));

  useEffect(() => {
    attachLifecycleListeners();
    const listener = next => setSnap(next);
    listeners.add(listener);
    setSnap({ ...state });

    queryGpsPermission().then(perm => {
      if (perm === 'granted' && autoInitIfGranted && isGpsSnapshotStale(state)) {
        requestGpsLocation({ forceFresh: true });
      }
    });

    if (autoWatch) {
      watchConsumerCount += 1;
      if (checkEnvironment()) {
        if (state.lat === null && !state.loading && state.permission !== 'denied') {
          requestGpsLocation({ forceFresh: true });
        }
        startWatchInternal();
      }
    }

    return () => {
      listeners.delete(listener);
      if (autoWatch) {
        watchConsumerCount = Math.max(0, watchConsumerCount - 1);
        if (watchConsumerCount === 0) {
          stopWatchInternal();
        }
      }
    };
  }, [autoWatch, autoInitIfGranted]);

  return {
    ...snap,
    isStale: isGpsSnapshotStale(snap),
    refresh: (forceFresh = true) => requestGpsLocation({ forceFresh }),
    checkPermission: queryGpsPermission
  };
}
