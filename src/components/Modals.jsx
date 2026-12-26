import React, { useState, useEffect } from 'react';
import { X, Camera, RefreshCw, Send, Phone, Mail, Clock, HelpCircle, CheckCircle, ExternalLink, ShieldAlert } from 'lucide-react';

export function ModalWrapper({ title, isOpen, onClose, children }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="fixed inset-0" 
        onClick={onClose} 
      />
      <div className="relative bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-150 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <h3 className="text-base sm:text-lg font-bold text-[#0B3673]">
            {title}
          </h3>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="mt-4">
          {children}
        </div>
      </div>
    </div>
  );
}

// 2. Show QR Modal
export function ShowQrModal({ isOpen, onClose }) {
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    if (!isOpen) return;
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 60));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  return (
    <ModalWrapper title="QR កូដសម្រាប់ចូលគណនី" isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <p className="text-xs text-slate-500 mb-3">
          ប្រើប្រាស់ទូរសព្ទរបស់អ្នកដើម្បីស្កេន QR Code នេះសម្រាប់ការចូលគណនីភ្លាមៗ
        </p>

        {/* QR Code Container */}
        <div className="relative p-4 bg-white border-2 border-dashed border-blue-300 rounded-2xl shadow-inner my-2 flex items-center justify-center">
          {/* Simulated QR Code Graphic with SVG */}
          <div className="w-48 h-48 bg-white flex items-center justify-center relative">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              {/* QR Pattern Representation */}
              <rect width="100" height="100" fill="#ffffff"/>
              {/* Corner 1 */}
              <rect x="5" y="5" width="28" height="28" fill="#0B3673" rx="4"/>
              <rect x="9" y="9" width="20" height="20" fill="#ffffff" rx="2"/>
              <rect x="13" y="13" width="12" height="12" fill="#0B3673" rx="1"/>
              {/* Corner 2 */}
              <rect x="67" y="5" width="28" height="28" fill="#0B3673" rx="4"/>
              <rect x="71" y="9" width="20" height="20" fill="#ffffff" rx="2"/>
              <rect x="75" y="13" width="12" height="12" fill="#0B3673" rx="1"/>
              {/* Corner 3 */}
              <rect x="5" y="67" width="28" height="28" fill="#0B3673" rx="4"/>
              <rect x="9" y="71" width="20" height="20" fill="#ffffff" rx="2"/>
              <rect x="13" y="75" width="12" height="12" fill="#0B3673" rx="1"/>
              {/* Data modules */}
              <rect x="38" y="10" width="5" height="5" fill="#0B3673"/>
              <rect x="48" y="12" width="6" height="6" fill="#0B3673"/>
              <rect x="38" y="24" width="8" height="4" fill="#0B3673"/>
              <rect x="52" y="22" width="7" height="6" fill="#0B3673"/>
              <rect x="12" y="38" width="6" height="6" fill="#0B3673"/>
              <rect x="24" y="42" width="5" height="8" fill="#0B3673"/>
              <rect x="68" y="38" width="6" height="6" fill="#0B3673"/>
              <rect x="80" y="42" width="6" height="5" fill="#0B3673"/>
              <rect x="38" y="38" width="24" height="24" fill="#0B3673" rx="4"/>
              <rect x="42" y="42" width="16" height="16" fill="#ffffff" rx="2"/>
              <rect x="45" y="45" width="10" height="10" fill="#f59e0b" rx="1"/>
              {/* Bottom right modules */}
              <rect x="38" y="70" width="8" height="5" fill="#0B3673"/>
              <rect x="52" y="68" width="6" height="8" fill="#0B3673"/>
              <rect x="70" y="70" width="7" height="7" fill="#0B3673"/>
              <rect x="82" y="72" width="8" height="5" fill="#0B3673"/>
              <rect x="68" y="84" width="9" height="7" fill="#0B3673"/>
              <rect x="82" y="82" width="7" height="8" fill="#0B3673"/>
            </svg>
            {/* Center Logo overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 bg-white rounded-full p-1 shadow-md border border-amber-400">
                <img src="./logo.png" alt="RSR" className="w-full h-full object-contain" />
              </div>
            </div>
          </div>
        </div>

        {/* Expiry info */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          <span>កូដនឹងផុតកំណត់ក្នុងរយៈពេល: <strong className="text-amber-600">{countdown}s</strong></span>
        </div>

        <button
          onClick={() => setCountdown(60)}
          className="mt-4 flex items-center gap-1.5 text-xs text-[#0B3673] hover:underline font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>បង្កើត QR កូដថ្មី</span>
        </button>
      </div>
    </ModalWrapper>
  );
}

// 4. Support Contact Modal
export function SupportModal({ isOpen, onClose }) {
  return (
    <ModalWrapper title="ជំនួយគាំទ្របច្ចេកទេស និងទំនាក់ទំនង" isOpen={isOpen} onClose={onClose}>
      <div className="space-y-3.5 text-xs sm:text-sm">
        <p className="text-slate-600 text-xs leading-relaxed">
          ក្នុងករណីជួបប្រទះបញ្ហាក្នុងការចូលប្រើប្រាស់ ឬត្រូវការជំនួយបច្ចេកទេស សូមទាក់ទងសាលា៖
        </p>

        <div className="space-y-2.5">
          <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <p className="font-semibold text-slate-800">សូមទាក់ទងនាយកសាលាដោយផ្ទាល់នៅសាលា</p>
          </div>

          {/* Working Days */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-slate-500 font-medium">ថ្ងៃ និងម៉ោងបម្រើការងារ</p>
              <p className="font-semibold text-slate-800">ថ្ងៃចន្ទ ដល់ ថ្ងៃសុក្រ (រាល់ម៉ោងធ្វើការ)</p>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full bg-[#0B3673] text-white py-2.5 rounded-xl font-medium text-xs sm:text-sm hover:bg-[#072552] transition"
          >
            យល់ព្រម
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
}

// 5. Forgot Password Modal
export function ForgotPasswordModal({ isOpen, onClose }) {
  return (
    <ModalWrapper title="ភ្លេចលេខសម្ងាត់" isOpen={isOpen} onClose={onClose}>
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          សូមទាក់ទងនាយកសាលា ឬអ្នកគ្រប់គ្រងប្រព័ន្ធដោយផ្ទាល់។ គាត់អាចដាក់លេខសម្ងាត់ថ្មីឱ្យអ្នក
          នៅក្នុងម៉ឺនុយ <strong>«គ្រូបង្រៀន & គណនី»</strong>។
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full bg-[#0B3673] text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-[#072552]"
        >
          បិទផ្ទាំង
        </button>
      </div>
    </ModalWrapper>
  );
}
