import React, { useState, useEffect } from 'react';
import {
  Download,
  X,
  Smartphone,
  Monitor,
  CheckCircle2,
  Share2,
  PlusSquare,
  RefreshCw,
  MoreVertical,
  ShieldCheck
} from 'lucide-react';
import {
  subscribeInstallState,
  triggerNativeInstall,
  detectDevicePlatform
} from '../utils/pwaManager';

export default function InstallPrompt({ isOpen, onClose }) {
  const [installState, setInstallState] = useState({
    canPrompt: false,
    isInstalled: false,
    platform: detectDevicePlatform()
  });
  const [guideTab, setGuideTab] = useState(() => detectDevicePlatform());
  const [installing, setInstalling] = useState(false);
  const [manualTip, setManualTip] = useState(false);

  useEffect(() => {
    return subscribeInstallState(next => {
      setInstallState(next);
      if (next.isInstalled) setManualTip(false);
    });
  }, []);

  useEffect(() => {
    if (isOpen) {
      setGuideTab(installState.platform);
      setManualTip(false);
    }
  }, [isOpen, installState.platform]);

  const handleInstallClick = async () => {
    if (installState.canPrompt) {
      setInstalling(true);
      try {
        const res = await triggerNativeInstall();
        if (res?.outcome === 'accepted') {
          setManualTip(false);
        }
      } finally {
        setInstalling(false);
      }
    } else {
      setManualTip(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1300] flex items-center justify-center p-3.5 sm:p-4 bg-slate-900/55 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#053463] leading-snug">
                ដំឡើងកម្មវិធីផ្លូវការ (App Shortcut)
              </h3>
              <p className="text-[11px] text-slate-500">ដំណើរការលឿន និងធ្វើបច្ចុប្បន្នភាពស្វ័យប្រវត្តិ</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            aria-label="បិទ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          {/* App Identity Card */}
          <div className="flex items-center gap-3.5 p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl">
            <div className="w-12 h-12 rounded-xl bg-white p-1 shadow-sm border border-amber-300 shrink-0">
              <img src="./logo.png" alt="RSR" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="font-bold text-xs sm:text-sm text-[#053463] truncate">
                សាលាចំណេះទូទៅ អ.អេស.អ
              </h4>
              <p className="text-[11px] text-slate-500 font-sans truncate">
                R.S.R General Education School
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  <span>PWA ផ្លូវការ</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-bold">
                  <RefreshCw className="w-3 h-3" />
                  <span>Auto-Update</span>
                </span>
              </div>
            </div>
          </div>

          {/* Sync Guarantee Notice */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] sm:text-xs text-slate-600 leading-relaxed flex items-start gap-2">
            <RefreshCw className="w-4 h-4 text-[#053463] shrink-0 mt-0.5" />
            <span>
              <strong>ធ្វើសមកាលកម្មដូចគ្នា ១០០%៖</strong> ទិន្នន័យ និងមុខងារទាំងអស់លើ Shortcut និង Browser ដំណើរការដូចគ្នា។ ពេលនាយក ឬ Developer កែប្រែទិន្នន័យ ឬ Version ថ្មី ប្រព័ន្ធនឹងធ្វើបច្ចុប្បន្នភាពដោយស្វ័យប្រវត្តិ (លើឧបករណ៍តែមួយភ្លាមៗ និងឆ្លងឧបករណ៍ពេលភ្ជាប់ Cloud Database)។
            </span>
          </div>

          {installState.isInstalled ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-1.5">
              <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-emerald-800">
                បានដំឡើងកម្មវិធីរួចរាល់ហើយ!
              </p>
              <p className="text-xs text-emerald-700">
                លោកគ្រូ/អ្នកគ្រូកំពុងប្រើប្រាស់កម្មវិធីផ្លូវការដោយផ្ទាល់ពី Home Screen / Desktop។
              </p>
            </div>
          ) : (
            <>
              {/* Instant 1-Click Install Button (works directly when browser supports prompt) */}
              {installState.platform !== 'ios' && (
                <button
                  type="button"
                  disabled={installing}
                  onClick={handleInstallClick}
                  className="w-full bg-[#053463] hover:bg-[#084482] disabled:opacity-70 text-white py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition"
                >
                  <Download className={`w-4 h-4 ${installing ? 'animate-bounce' : ''}`} />
                  <span>
                    {installState.canPrompt
                      ? 'ដំឡើងភ្លាមៗឥឡូវនេះ (Install App)'
                      : 'ដំឡើងកម្មវិធីជា Shortcut'}
                  </span>
                </button>
              )}

              {/* Platform Selector Tabs */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setGuideTab('android')}
                  className={`py-1.5 px-2 rounded-lg transition inline-flex items-center justify-center gap-1 ${
                    guideTab === 'android' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuideTab('ios')}
                  className={`py-1.5 px-2 rounded-lg transition inline-flex items-center justify-center gap-1 ${
                    guideTab === 'ios' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>iPhone / iPad</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuideTab('desktop')}
                  className={`py-1.5 px-2 rounded-lg transition inline-flex items-center justify-center gap-1 ${
                    guideTab === 'desktop' ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>កុំព្យូទ័រ</span>
                </button>
              </div>

              {/* Clean Platform-Specific Official Steps */}
              <div
                className={`p-3.5 rounded-xl border text-xs text-slate-700 space-y-2 transition ${
                  manualTip ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200'
                }`}
              >
                {guideTab === 'ios' ? (
                  <>
                    <p className="font-bold text-[#053463]">ការដំឡើងលើ iPhone / iPad (Safari)៖</p>
                    <div className="flex items-center gap-2">
                      <Share2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>១. ចុចប៊ូតុង <strong>Share</strong> (រូបសញ្ញាព្រួញឡើងលើ)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <PlusSquare className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>២. ជ្រើសយក <strong>«Add to Home Screen»</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>៣. ចុច <strong>«Add»</strong> ដើម្បីដាក់ Shortcut លើអេក្រង់</span>
                    </div>
                  </>
                ) : guideTab === 'android' ? (
                  <>
                    <p className="font-bold text-[#053463]">ការដំឡើងលើទូរសព្ទ Android (Chrome)៖</p>
                    <div className="flex items-center gap-2">
                      <MoreVertical className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>១. ចុចសញ្ញាចុច ៣ <strong>(⋮)</strong> នៅជ្រុងខាងលើស្តាំ</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>២. ជ្រើសយក <strong>«Install app»</strong> ឬ <strong>«Add to Home screen»</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>៣. ចុច <strong>«Install»</strong> ជាការស្រេច</span>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="font-bold text-[#053463]">ការដំឡើងលើកុំព្យូទ័រ (Chrome / Edge)៖</p>
                    <div className="flex items-center gap-2">
                      <Download className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>១. ចុចរូបតំណាង <strong>Install / ទាញយក</strong> នៅចុងខាងស្តាំនៃ Address Bar</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>២. ចុចប៊ូតុង <strong>«Install»</strong> ដើម្បីដាក់លើ Desktop & Taskbar</span>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          <button
            onClick={onClose}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
          >
            បិទផ្ទាំង
          </button>
        </div>
      </div>
    </div>
  );
}
