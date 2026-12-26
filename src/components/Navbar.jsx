import React, { useState } from 'react';
import { Menu, X, Smartphone, Monitor, Download, Shield, Info, Phone, ExternalLink } from 'lucide-react';

export default function Navbar({ onOpenSupport, onInstallClick, isInstallable }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs px-4 py-2.5 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Logo & School Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full p-0.5 bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-sm flex items-center justify-center shrink-0">
              <img 
                src="./logo.png" 
                alt="RSR Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-[#0B3673] text-sm sm:text-base leading-tight">
                សាលាចំណេះទូទៅ អ.អេស.អ
              </span>
              <span className="font-sans font-semibold text-[#1e40af] text-[10px] sm:text-xs tracking-wider uppercase">
                R.S.R GENERAL EDUCATION SCHOOL
              </span>
            </div>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2">
            {isInstallable && (
              <button
                onClick={onInstallClick}
                className="hidden sm:inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1.5 rounded-lg border border-amber-300 transition"
                title="ដំឡើងជា Shortcut កម្មវិធី"
              >
                <Download className="w-3.5 h-3.5 text-amber-600" />
                <span>ដំឡើងកម្មវិធី</span>
              </button>
            )}

            {/* Hamburger Button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-lg text-[#0B3673] hover:bg-slate-100 transition focus:outline-none"
              aria-label="Menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6 stroke-[2.2]" />}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-over Drawer Menu */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setIsOpen(false)}
          />

          {/* Drawer content */}
          <div className="relative w-full max-w-xs bg-white h-full shadow-2xl p-6 flex flex-col justify-between z-10 animate-in slide-in-from-right duration-200">
            <div>
              {/* Drawer header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <img src="./logo.png" alt="RSR" className="w-8 h-8 object-contain" />
                  <span className="font-bold text-slate-800 text-sm">ប្រព័ន្ធសាលា អ.អេស.អ</span>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Menu items */}
              <div className="mt-5 space-y-1">
                <a 
                  href="#" 
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0B3673] transition"
                >
                  <Shield className="w-4 h-4 text-blue-600" />
                  <span>ទំព័រដើម / ចូលប្រើប្រាស់</span>
                </a>

                <button 
                  onClick={() => { setIsOpen(false); onOpenSupport(); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0B3673] transition text-left"
                >
                  <Phone className="w-4 h-4 text-blue-600" />
                  <span>ជំនួយគាំទ្រ និងទំនាក់ទំនង</span>
                </button>

                <button 
                  onClick={() => { setIsOpen(false); onInstallClick(); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-amber-900 bg-amber-50 hover:bg-amber-100 transition text-left"
                >
                  <Download className="w-4 h-4 text-amber-600" />
                  <span>ដំឡើងជា Shortcut កម្មវិធី</span>
                </button>
              </div>
            </div>

            {/* Drawer footer */}
            <div className="pt-4 border-t border-slate-100 text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-slate-600">សាលាចំណេះទូទៅ អ.អេស.អ</p>
              <p>R.S.R General Education School</p>
              <p className="text-[10px]">Version 1.0.0 (PWA Ready)</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
