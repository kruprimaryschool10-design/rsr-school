import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ChevronRight, Camera, CheckCircle2, AlertCircle } from 'lucide-react';
import { signIn } from '../services/cloudSession';

export default function LoginForm({ 
  onLoginSuccess,
  onOpenScanQr, 
  onForgotPassword 
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setNotification({
        type: 'error',
        message: 'សូមបញ្ចូលឈ្មោះអ្នកប្រើប្រាស់ និងលេខសម្ងាត់ឱ្យបានត្រឹមត្រូវ!'
      });
      setTimeout(() => setNotification(null), 4000);
      return;
    }

    setIsLoading(true);
    try {
      const user = await signIn(username, password);
      try {
        sessionStorage.removeItem('rsr_dev_mode_active');
      } catch { /* ignore */ }
      onLoginSuccess(user);
    } catch (err) {
      setNotification({ type: 'error', message: err.message });
      setIsLoading(false);
    }
  };

  return (
    <div className="relative w-full h-full bg-white rounded-2xl lg:rounded-r-2xl lg:rounded-l-none p-6 sm:p-8 lg:p-10 flex flex-col justify-center shadow-lg lg:shadow-none border lg:border-none border-slate-100">
      {['', 'is-right', 'is-bottom', 'is-right is-bottom'].map(c => (
        <span key={c} className={`rsr-kbach-corner ${c}`} aria-hidden="true" />
      ))}
      <div className="relative">
        {/* Header Title */}
        <div className="text-center lg:text-left mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B3673] tracking-normal">
            ចូលគណនី
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 font-normal">
            សូមស្វាគមន៍! បញ្ចូលព័ត៌មានរបស់អ្នក
          </p>
        </div>

        {/* Alert Notification */}
        {notification && (
          <div className={`mb-5 p-3 rounded-xl flex items-center gap-2.5 text-xs sm:text-sm ${
            notification.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}>
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username Input */}
          <div className="space-y-1.5">
            <label className="block text-xs sm:text-sm font-semibold text-slate-700">
              ឈ្មោះអ្នកប្រើប្រាស់
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="បញ្ចូលឈ្មោះអ្នកប្រើប្រាស់"
                className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/30 focus:border-[#0B3673] transition shadow-xs"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs sm:text-sm font-semibold text-slate-700">
                លេខសម្ងាត់
              </label>
              <button
                type="button"
                onClick={onForgotPassword}
                className="text-xs text-[#0B3673] hover:text-blue-700 hover:underline font-medium focus:outline-none"
              >
                ភ្លេចលេខសម្ងាត់?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="បញ្ចូលលេខសម្ងាត់"
                className="w-full pl-10 pr-11 py-2.5 sm:py-3 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B3673]/30 focus:border-[#0B3673] transition shadow-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 bg-[#0B3673] hover:bg-[#072552] active:scale-[0.99] text-white font-medium py-3 px-4 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 group disabled:opacity-75 disabled:pointer-events-none"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <User className="w-4 h-4 text-white/90" />
                <span className="text-sm font-semibold">ចូលគណនី</span>
                <ChevronRight className="w-4 h-4 text-white/80 group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
        </form>

        {/* Desktop-only: Divider with "ឬ" & Scan QR Button (as shown in desktop mockup) */}
        <div className="hidden lg:block">
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-400 font-medium">ឬ</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenScanQr}
            className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition shadow-xs hover:border-slate-300"
          >
            <Camera className="w-4 h-4 text-slate-600" />
            <span>ស្កេន QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}
