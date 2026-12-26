import React, { useEffect, useState } from 'react';
import {
  MapPin,
  ShieldAlert,
  RefreshCw,
  HelpCircle,
  X,
  CheckCircle2,
  Smartphone,
  Monitor,
  Navigation
} from 'lucide-react';
import { detectGpsDevice, useGpsLocation } from '../../utils/gpsManager';

const SESSION_PROMPT_KEY = 'rsr_loc_prompt_dismissed';

export function LocationGuideModal({ open, onClose, errorCode = '', onRetry, loading = false }) {
  const [tab, setTab] = useState(() => detectGpsDevice());

  useEffect(() => {
    if (open) setTab(detectGpsDevice());
  }, [open]);

  if (!open) return null;

  return (
    <div className="print-hide fixed inset-0 z-[1400] flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden font-khmer">
        <div className="bg-gradient-to-r from-[#053463] via-[#0B3673] to-[#1552a4] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Navigation className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm sm:text-[15px] leading-snug">វិធីបើកទីតាំង (Location / GPS)</h3>
              <p className="text-[11px] text-blue-100/90 mt-0.5">
                សម្រាប់ចុះ និងចេញវត្តមាននៅក្នុងតំបន់សាលា
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/15 text-white/90 shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {errorCode === 'insecure' && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
              <strong>ចំណាំបច្ចេកទេស៖</strong> Browser លើទូរសព្ទមិនអនុញ្ញាតឱ្យបើក GPS លើតំណភ្ជាប់ <code>http://</code> ធម្មតាទេ។ ពេលដាក់ឱ្យប្រើផ្លូវការលើ <strong>HTTPS</strong> (ដូចជា Netlify) GPS នឹងដំណើរការដោយស្វ័យប្រវត្តិ។
            </div>
          )}

          {/* Device Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-2xl text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setTab('android')}
              className={`py-2 px-2 rounded-xl inline-flex items-center justify-center gap-1 transition ${
                tab === 'android' ? 'bg-white text-[#053463] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('ios')}
              className={`py-2 px-2 rounded-xl inline-flex items-center justify-center gap-1 transition ${
                tab === 'ios' ? 'bg-white text-[#053463] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>iPhone</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('desktop')}
              className={`py-2 px-2 rounded-xl inline-flex items-center justify-center gap-1 transition ${
                tab === 'desktop' ? 'bg-white text-[#053463] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>កុំព្យូទ័រ</span>
            </button>
          </div>

          {tab === 'android' && (
            <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-decimal pl-5">
              <li>អូសអេក្រង់ទូរសព្ទពីលើចុះក្រោម ហើយបើកប៊ូតុង <strong>Location / GPS</strong>។</li>
              <li>នៅលើ Chrome ចុចរូប <strong>សោ / ការកំណត់</strong> នៅខាងឆ្វេងអាសយដ្ឋានវេបសាយ។</li>
              <li>ជ្រើស <strong>Permissions → Location → Allow</strong>។</li>
              <li>ចុចប៊ូតុង <strong>«សាកល្បងចាប់ទីតាំងឥឡូវនេះ»</strong> ខាងក្រោម។</li>
            </ol>
          )}

          {tab === 'ios' && (
            <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-decimal pl-5">
              <li>ចូល <strong>Settings → Privacy &amp; Security → Location Services</strong> → បើក <strong>ON</strong>។</li>
              <li>ចូល <strong>Safari Websites</strong> → ជ្រើស <strong>While Using the App</strong> (បើក Precise Location)។</li>
              <li>នៅលើ Safari ចុចរូប <strong>AA</strong> នៅខាងឆ្វេងអាសយដ្ឋាន → <strong>Website Settings → Location → Allow</strong>។</li>
              <li>ត្រឡប់មកវិញ ហើយចុចប៊ូតុង <strong>«សាកល្បងចាប់ទីតាំងឥឡូវនេះ»</strong> ខាងក្រោម។</li>
            </ol>
          )}

          {tab === 'desktop' && (
            <ol className="space-y-2.5 text-xs text-slate-700 leading-relaxed list-decimal pl-5">
              <li>ចុចរូប <strong>សោ / របារកំណត់</strong> នៅខាងឆ្វេងអាសយដ្ឋាន URL ក្នុង Chrome ឬ Edge។</li>
              <li>នៅត្រង់ <strong>Location</strong> ជ្រើស <strong>Allow</strong>។</li>
              <li>បើប្រើ Windows សូមបើក <strong>Settings → Privacy → Location → ON</strong>។</li>
              <li>ចុចប៊ូតុង <strong>«សាកល្បងចាប់ទីតាំងឥឡូវនេះ»</strong> ខាងក្រោម។</li>
            </ol>
          )}

          <div className="pt-2 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                if (onRetry) await onRetry();
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#053463] hover:bg-[#072552] disabled:opacity-60 text-white text-xs font-bold shadow-sm transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'កំពុងផ្ទៀងផ្ទាត់...' : 'សាកល្បងចាប់ទីតាំងឥឡូវនេះ'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
            >
              បិទ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Smart App-Wide Location Readiness Banner & First-Visit Prompt
 * - Hidden for Developer accounts
 * - Hidden when enforceGeofence is disabled
 * - Hidden automatically once Location is granted & active
 */
export default function LocationGateBanner({ isDeveloper = false, enforceGeofence = true, onOpenAttendance = null }) {
  const gps = useGpsLocation({ autoWatch: false, autoInitIfGranted: !isDeveloper && enforceGeofence });
  const [showGuide, setShowGuide] = useState(false);
  const [showInitialPrompt, setShowInitialPrompt] = useState(false);

  const shouldEnforce = !isDeveloper && enforceGeofence;
  const isReady = gps.permission === 'granted' && gps.lat !== null && !gps.isStale && !gps.errorCode;

  useEffect(() => {
    if (!shouldEnforce || isReady) {
      setShowInitialPrompt(false);
      return;
    }
    if (gps.permission === 'unknown') return;
    // Show polite one-time modal prompt per browser session when Location isn't allowed/active yet
    try {
      const dismissed = sessionStorage.getItem(SESSION_PROMPT_KEY) === '1';
      if (!dismissed && (gps.permission === 'prompt' || gps.permission === 'denied' || gps.errorCode === 'unavailable')) {
        setShowInitialPrompt(true);
      }
    } catch {
      // ignore storage issues
    }
  }, [shouldEnforce, isReady, gps.permission, gps.errorCode]);

  if (!shouldEnforce || isReady) return null;

  const dismissPrompt = () => {
    setShowInitialPrompt(false);
    try {
      sessionStorage.setItem(SESSION_PROMPT_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleEnableLocation = async () => {
    const res = await gps.refresh(true);
    if (res.ok) {
      setShowInitialPrompt(false);
      setShowGuide(false);
      if (onOpenAttendance) return;
    } else if (res.errorCode === 'denied' || res.errorCode === 'insecure' || res.errorCode === 'unavailable') {
      setShowInitialPrompt(false);
      setShowGuide(true);
    }
  };

  const isDeniedOrBlocked =
    gps.permission === 'denied' ||
    gps.errorCode === 'denied' ||
    gps.errorCode === 'insecure' ||
    gps.errorCode === 'unsupported';

  // If permission already granted and just grabbing first fix, keep banner ultra-quiet
  if (gps.permission === 'granted' && gps.loading && gps.lat === null) {
    return (
      <div className="print-hide mb-3 rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 flex items-center gap-2 text-[11px] font-bold text-sky-800">
        <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
        <span>កំពុងចាប់សញ្ញាទីតាំង GPS សម្រាប់ចុះវត្តមាន...</span>
      </div>
    );
  }

  return (
    <>
      {/* Slim Persistent Readiness Banner (Until Location Is Active) */}
      <div
        className={`print-hide mb-3 rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs ${
          isDeniedOrBlocked
            ? 'bg-rose-50 border-rose-200 text-rose-900'
            : 'bg-gradient-to-r from-[#eff5fd] to-[#fef9e7] border-[#053463]/20 text-[#053463]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isDeniedOrBlocked ? 'bg-rose-100 text-rose-600' : 'bg-[#053463] text-amber-300'
            }`}
          >
            {isDeniedOrBlocked ? <ShieldAlert className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold leading-snug">
              {gps.errorCode === 'insecure'
                ? 'Browser ទាមទារ HTTPS ដើម្បីចាប់ទីតាំង GPS'
                : isDeniedOrBlocked
                  ? 'ទីតាំង (Location) ត្រូវបានបិទ — មិនអាចចុះវត្តមានបានទេ'
                  : gps.errorCode === 'unavailable'
                    ? 'សូមបើក GPS / Location លើឧបករណ៍របស់អ្នក'
                    : 'តម្រូវឱ្យបើកទីតាំង (Location) ដើម្បីចុះ/ចេញវត្តមាន'}
            </p>
            <p className="text-[10.5px] opacity-80 leading-snug">
              {gps.errorCode === 'insecure'
                ? 'សូមប្រើតំណភ្ជាប់ HTTPS ផ្លូវការ ដើម្បីឱ្យ GPS ដំណើរការពេញលេញ'
                : isDeniedOrBlocked
                  ? 'សូមចុច «វិធីបើក» ដើម្បីអនុញ្ញាត Location ក្នុងការកំណត់ Browser'
                  : 'ប្រព័ន្ធប្រើទីតាំងដើម្បីផ្ទៀងផ្ទាត់ថាអ្នកស្ថិតក្នុងតំបន់សាលាពិតប្រាកដ'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={gps.loading}
            onClick={handleEnableLocation}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition shadow-2xs disabled:opacity-60 ${
              isDeniedOrBlocked
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-[#053463] hover:bg-[#072552] text-white'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${gps.loading ? 'animate-spin' : ''}`} />
            <span>{gps.loading ? 'កំពុងចាប់...' : isDeniedOrBlocked ? 'សាកល្បងម្តងទៀត' : 'បើក Location'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>វិធីបើក</span>
          </button>
        </div>
      </div>

      {/* Polite First-Visit Permission Modal (Per Session, Never Traps Users) */}
      {showInitialPrompt && (
        <div className="print-hide fixed inset-0 z-[1350] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="relative z-10 w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden font-khmer text-center">
            <div className="bg-gradient-to-br from-[#053463] via-[#0B3673] to-[#1757ad] text-white px-5 pt-6 pb-5 space-y-2">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-white/15 border border-amber-300/40 flex items-center justify-center shadow-inner">
                <MapPin className="w-7 h-7 text-amber-300" />
              </div>
              <h3 className="font-bold text-base leading-snug">សូមបើកទីតាំង (Location)</h3>
              <p className="text-[11.5px] text-blue-100 leading-relaxed">
                ប្រព័ន្ធសាលាចំណេះទូទៅ អ.អេស.អ តម្រូវឱ្យបើក <strong>Location / GPS</strong> ដើម្បីចាប់ទីតាំងពិតប្រាកដពេលចុះ និងចេញវត្តមាន។
              </p>
            </div>

            <div className="p-5 space-y-3">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-left text-[11px] text-slate-600 space-y-1">
                <p className="flex items-center gap-1.5 font-semibold text-[#053463]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>ប្រើតែពេលចុះ / ចេញវត្តមានប៉ុណ្ណោះ</span>
                </p>
                <p className="flex items-center gap-1.5 font-semibold text-[#053463]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>រក្សាភាពយុត្តិធម៌ និងត្រឹមត្រូវជាផ្លូវការ</span>
                </p>
              </div>

              <button
                type="button"
                disabled={gps.loading}
                onClick={handleEnableLocation}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#053463] to-[#1552a4] hover:from-[#04294f] hover:to-[#0d4287] text-white text-xs sm:text-sm font-bold shadow-sm transition disabled:opacity-60"
              >
                {gps.loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                <span>{gps.loading ? 'កំពុងស្នើសុំទីតាំង...' : 'បើក Location ឥឡូវនេះ'}</span>
              </button>

              <div className="flex items-center justify-center gap-3 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setShowInitialPrompt(false);
                    setShowGuide(true);
                  }}
                  className="text-[#0d5ea8] hover:underline"
                >
                  វិធីបើកលើឧបករណ៍
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={dismissPrompt}
                  className="text-slate-500 hover:text-slate-700"
                >
                  បន្តមើលសិន
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <LocationGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        errorCode={gps.errorCode}
        loading={gps.loading}
        onRetry={async () => {
          const res = await gps.refresh(true);
          if (res.ok) setShowGuide(false);
        }}
      />
    </>
  );
}
