import React, { useState, useEffect } from 'react';
import { Sparkles, MapPin } from 'lucide-react';

export default function SchoolBrandBanner({ user }) {
  const [currentDate, setCurrentDate] = useState('Tuesday, November 24, 2026');

  // Retrieve active user from prop or localStorage with real-time sync
  const [activeUser, setActiveUser] = useState(() => {
    if (user) return user;
    try {
      const saved = localStorage.getItem('rsr_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('rsr_current_user');
        if (saved) setActiveUser(JSON.parse(saved));
      } catch {
        // ignore
      }
    };
    window.addEventListener('rsr_current_user_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('rsr_current_user_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const isTeacher = activeUser?.role === 'teacher';

  useEffect(() => {
    try {
      const now = new Date();
      const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      setCurrentDate(now.toLocaleDateString('en-US', options));
    } catch {
      // keep fallback
    }
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0080dc] via-[#0256a8] to-[#082b6b] text-white p-5 sm:p-6 lg:p-7 shadow-xl border border-blue-400/20">
      {/* Decorative background glow */}
      <div className="absolute inset-0 bg-radial-gradient from-white/10 to-transparent pointer-events-none" />
      <div className="absolute -right-16 -top-16 w-64 h-64 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-4 sm:gap-6">
        {/* Left: School Circular Logo with Golden Border */}
        <div className="relative shrink-0">
          <div className="w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 rounded-full p-1.5 bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 shadow-2xl flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-white p-1 flex items-center justify-center overflow-hidden">
              <img 
                src="./logo.png" 
                alt="R.S.R General Education School Logo" 
                className="w-full h-full object-contain filter drop-shadow-xs"
              />
            </div>
          </div>
        </div>

        {/* Right / Main Info */}
        <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left space-y-2">
          {/* Row 1: Badges + Date */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            {/* Academic Year (Yellow Pill) */}
            <div className="inline-flex items-center gap-1 bg-[#facc15] text-slate-950 font-bold text-xs sm:text-[13px] px-3 py-1 rounded-full shadow-xs">
              <span className="text-amber-900">★</span>
              <span>ឆ្នាំសិក្សា ២០២៦ - ២០២៧</span>
            </div>

            {/* System Tag (Red Pill) */}
            <div className="inline-flex items-center bg-[#dc2626] text-white font-bold text-xs sm:text-[13px] px-3 py-1 rounded-full shadow-xs">
              <span>ប្រព័ន្ធគ្រប់គ្រង</span>
            </div>

            {/* Role Badge (Translucent Blue with Avatar/Crown or Teacher icon) */}
            <div className="inline-flex items-center gap-1.5 bg-white/20 hover:bg-white/25 text-white text-xs sm:text-[13px] font-medium px-3 py-1 rounded-full backdrop-blur-xs border border-white/20 shadow-xs transition">
              {activeUser?.photo ? (
                <img 
                  src={activeUser.photo} 
                  alt={activeUser.name || 'User'} 
                  className="w-5 h-5 rounded-full object-cover border border-white/70 shadow-2xs shrink-0" 
                />
              ) : isTeacher ? (
                <span>👨‍🏫</span>
              ) : (
                <span>👑</span>
              )}
              {isTeacher ? (
                <span>គ្រូបង្រៀន {activeUser?.name ? `(${activeUser.name})` : ''}</span>
              ) : (
                <span>នាយក/នាយិកាសាលា</span>
              )}
            </div>

            {/* Live Date String */}
            <span className="text-white/90 text-xs sm:text-[13px] font-sans font-medium pl-1">
              {currentDate}
            </span>
          </div>

          {/* Row 2: Khmer School Name */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-normal drop-shadow-md pt-1">
            សាលាចំណេះទូទៅ អ.អេស.អ
          </h1>

          {/* Row 3: English Name in Bright Yellow/Gold */}
          <h2 className="text-xs sm:text-sm lg:text-base font-extrabold tracking-wider text-[#facc15] uppercase font-sans">
            R.S.R GENERAL EDUCATION SCHOOL
          </h2>

          {/* Row 4: Motto Pill & Location */}
          <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-2.5 sm:gap-4 text-xs sm:text-[13px]">
            {/* Motto Pill */}
            <div className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/25 px-3 py-1 rounded-full backdrop-blur-xs text-white shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
              <span className="font-medium">« វិន័យ គុណភាព សមត្ថភាព គុណធម៌ »</span>
            </div>

            {/* Location */}
            <div className="inline-flex items-center gap-1 text-white/90 font-medium">
              <MapPin className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>ភូមិត្រពាំងធំ ឃុំស្រឡប់ ស្រុកត្បូងឃ្មុំ ខេត្តត្បូងឃ្មុំ</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
