import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import LoginForm from './components/LoginForm';
import AppShell from './components/app/AppShell';
import ErrorBoundary from './components/app/ErrorBoundary';
import { 
  ForgotPasswordModal, 
  SupportModal 
} from './components/Modals';
import QrScanModal from './components/QrScanModal';
import InstallPrompt from './components/InstallPrompt';
import { getStoredTeachers, subscribeToSchoolData } from './data/schoolData';
import { signOut, onSessionEnded, hasUnsentChanges } from './services/cloudSession';
import { subscribeAppUpdate, applyPendingAppUpdate } from './utils/pwaManager';
import { RefreshCw, Download, Phone } from 'lucide-react';

export default function App() {
  // Current logged in user state (Persisted in localStorage and synced with latest staff roles)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('rsr_current_user');
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      const staff = getStoredTeachers();
      const matched = staff.find(t =>
        (parsed.username && t.username && t.username.toLowerCase() === parsed.username.toLowerCase()) ||
        (parsed.id && t.id === parsed.id)
      );
      if (matched) {
        const isDev = matched.isDeveloper === true || matched.role === 'Developer' || matched.id === 't-developer';
        const isDir = !isDev && !!matched.isDirector;
        const synced = {
          ...parsed,
          id: matched.id,
          username: matched.username,
          name: matched.name,
          englishName: matched.englishName || '',
          role: isDev ? 'developer' : isDir ? 'director' : 'teacher',
          isDeveloper: isDev,
          isDirector: isDir,
          isCreator: isDev || !!matched.isCreator,
          canSwitchDeveloper: isDev || !!matched.canSwitchDeveloper || String(matched.username || '').toLowerCase() === 'ysotheany_rsr123',
          classRole: matched.classRole,
          photo: matched.photo
        };
        localStorage.setItem('rsr_current_user', JSON.stringify(synced));
        return synced;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  // Modal states
  const [isScanQrOpen, setIsScanQrOpen] = useState(false);
  const [isForgotPassOpen, setIsForgotPassOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isInstallOpen, setIsInstallOpen] = useState(false);
  const [appUpdateReady, setAppUpdateReady] = useState(false);

  // Listen for new deployed PWA versions so Browser + Shortcut App always stay identical
  useEffect(() => subscribeAppUpdate(setAppUpdateReady), []);

  // Signed out by the server, for example after the password was changed
  useEffect(() => onSessionEnded(() => {
    localStorage.removeItem('rsr_current_user');
    setCurrentUser(null);
  }), []);

  // Warn before closing while some work has not reached the database
  useEffect(() => {
    const warn = e => {
      if (hasUnsentChanges()) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  // Keep logged-in user's profile/role/photo/shift synchronized live across Browser & Shortcut windows
  useEffect(() => {
    if (!currentUser) return undefined;
    return subscribeToSchoolData(() => {
      try {
        const staff = getStoredTeachers();
        const matched = staff.find(t =>
          (currentUser.id && t.id === currentUser.id) ||
          (currentUser.username && t.username && t.username.toLowerCase() === currentUser.username.toLowerCase())
        );
        if (!matched) {
          // Account was removed by Director/Developer — sign out cleanly for security/logic
          setCurrentUser(null);
          localStorage.removeItem('rsr_current_user');
          return;
        }
        const isDev = matched.isDeveloper === true || matched.role === 'Developer' || matched.id === 't-developer';
        const isDir = !isDev && !!matched.isDirector;
        const nextUser = {
          ...currentUser,
          id: matched.id,
          username: matched.username,
          name: matched.name,
          englishName: matched.englishName || '',
          role: isDev ? 'developer' : isDir ? 'director' : 'teacher',
          isDeveloper: isDev,
          isDirector: isDir,
          isCreator: isDev || !!matched.isCreator,
          canSwitchDeveloper: isDev || !!matched.canSwitchDeveloper || String(matched.username || '').toLowerCase() === 'ysotheany_rsr123',
          classRole: matched.classRole,
          shiftType: matched.shiftType,
          photo: matched.photo
        };
        if (JSON.stringify(nextUser) !== JSON.stringify(currentUser)) {
          setCurrentUser(nextUser);
          localStorage.setItem('rsr_current_user', JSON.stringify(nextUser));
        }
      } catch {
        // ignore
      }
    });
  }, [currentUser]);

  const updateBanner = appUpdateReady ? (
    <div className="print-hide fixed bottom-4 left-1/2 -translate-x-1/2 z-[1500] w-[calc(100%-1.5rem)] max-w-md bg-[#053463] text-white rounded-2xl px-4 py-3 shadow-2xl border border-amber-300/40 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <RefreshCw className="w-4 h-4 text-amber-300 animate-spin shrink-0" />
        <p className="text-xs font-bold leading-snug truncate">
          មានកំណែថ្មីនៃប្រព័ន្ធ — សូមធ្វើបច្ចុប្បន្នភាព
        </p>
      </div>
      <button
        type="button"
        onClick={applyPendingAppUpdate}
        className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#053463] text-[11px] font-extrabold shrink-0 whitespace-nowrap"
      >
        អាប់ដេតឥឡូវ
      </button>
    </div>
  ) : null;

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('rsr_current_user', JSON.stringify(user));
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    if (await signOut()) setCurrentUser(null);
  };

  // If logged in, render the unified standard AppShell wrapped in ErrorBoundary
  if (currentUser) {
    return (
      <ErrorBoundary>
        {updateBanner}
        <AppShell
          user={currentUser}
          onLogout={handleLogout}
        />
      </ErrorBoundary>
    );
  }

  // Otherwise, render the Login Screen (automatically responsive for Mobile & Desktop)
  return (
    <div className="min-h-screen flex flex-col font-khmer desktop-bg-pattern selection:bg-[#0B3673] selection:text-white">
      {updateBanner}
      {/* Mobile Navbar: Only visible on mobile/tablet screens (< lg) */}
      <div className="lg:hidden">
        <Navbar 
          onOpenSupport={() => setIsSupportOpen(true)}
          onInstallClick={() => setIsInstallOpen(true)}
          isInstallable={true}
        />
      </div>

      {/* Main Responsive Container */}
      <main className="relative flex-1 flex items-center justify-center p-3 sm:p-6 lg:p-10">
        <span className="rsr-kbach-side" aria-hidden="true" />
        <span className="rsr-kbach-side is-right" aria-hidden="true" />
        {/* On Mobile Screens (< lg): Stacked Layout */}
        <div className="w-full max-w-md mx-auto space-y-4 lg:hidden">
          <HeroBanner />
          <LoginForm 
            onLoginSuccess={handleLoginSuccess}
            onOpenScanQr={() => setIsScanQrOpen(true)}
            onForgotPassword={() => setIsForgotPassOpen(true)}
          />
        </div>

        {/* On Desktop Screens (>= lg): Centered Dual-Column Card */}
        <div className="relative hidden lg:block w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div className="grid grid-cols-12 min-h-[580px]">
            {/* Left Column: Hero Branding Banner */}
            <div className="col-span-5 h-full">
              <HeroBanner />
            </div>

            {/* Right Column: Login Form */}
            <div className="col-span-7 flex flex-col justify-center">
              <LoginForm 
                onLoginSuccess={handleLoginSuccess}
                onOpenScanQr={() => setIsScanQrOpen(true)}
                onForgotPassword={() => setIsForgotPassOpen(true)}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="bg-white/80 backdrop-blur-xs border-t border-slate-200/70 py-3 px-4 text-center text-xs text-slate-500 space-y-1.5">
        <div className="hidden lg:flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setIsInstallOpen(true)}
            className="inline-flex items-center gap-1.5 text-[#053463] hover:text-[#0d5ea8] font-bold transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ដំឡើងកម្មវិធីលើកុំព្យូទ័រ (Install App)</span>
          </button>
          <span className="text-slate-300">|</span>
          <button
            type="button"
            onClick={() => setIsSupportOpen(true)}
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#053463] font-semibold transition"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>ជំនួយគាំទ្របច្ចេកទេស</span>
          </button>
        </div>
        <p>© ២០២៦ សាលាចំណេះទូទៅ អ.អេស.អ (R.S.R General Education School). រក្សាសិទ្ធិគ្រប់យ៉ាង។</p>
      </footer>

      {/* Interactive Modals */}
      <QrScanModal
        isOpen={isScanQrOpen}
        onClose={() => setIsScanQrOpen(false)}
        onLoginSuccess={user => {
          setIsScanQrOpen(false);
          handleLoginSuccess(user);
        }}
      />
      <ForgotPasswordModal 
        isOpen={isForgotPassOpen} 
        onClose={() => setIsForgotPassOpen(false)} 
      />
      <SupportModal 
        isOpen={isSupportOpen} 
        onClose={() => setIsSupportOpen(false)} 
      />
      <InstallPrompt 
        isOpen={isInstallOpen} 
        onClose={() => setIsInstallOpen(false)} 
      />
    </div>
  );
}
