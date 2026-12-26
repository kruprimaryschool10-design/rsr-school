import React, { useState, useRef, useEffect } from 'react';
import {
  Save,
  Camera,
  Download,
  Upload,
  ShieldCheck,
  Database,
  LogOut,
  CheckCircle2,
  Trash2,
  KeyRound,
  School,
  CloudUpload
} from 'lucide-react';
import {
  getStoredTeachers,
  saveStoredTeachers,
  saveSchoolSettings,
  normalizeShiftSchedules,
  getSchoolYearOptions,
  exportAllSchoolData,
  importAllSchoolData,
  hasOldBrowserData,
  importOldBrowserData
} from '../../data/schoolData';
import { subscribeSyncState, syncNow, saveStaffAccount } from '../../services/cloudSession';
import { storageBytes } from '../../services/schoolStorage';
import { resizeImageTo4x6 } from '../../utils/imageUtils';

export default function SettingsView({ user, isDirector, isDeveloper = false, settings, onLogout }) {
  const [toast, setToast] = useState(null);
  const [sync, setSync] = useState({ status: 'syncing', pending: false, lastSyncAt: null });
  useEffect(() => subscribeSyncState(setSync), []);
  const fileInputRef = useRef(null);
  const photoInputRef = useRef(null);

  // Personal Profile State
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    englishName: user?.englishName || '',
    newPassword: '',
    photo: user?.photo || null
  });

  const [fontSize, setFontSize] = useState(() => localStorage.getItem('rsr_font_size') || 'md');

  const handleFontSizeChange = next => {
    setFontSize(next);
    const map = { sm: '14.5px', md: '16px', lg: '17.5px' };
    if (map[next]) document.documentElement.style.fontSize = map[next];
    try { localStorage.setItem('rsr_font_size', next); } catch { /* ignore */ }
    showToast('បានផ្លាស់ប្តូរទំហំអក្សររួចរាល់!');
  };

  // School Settings State (Director only)
  const [schoolForm, setSchoolForm] = useState({
    schoolNameKh: settings.schoolNameKh || '',
    schoolNameEn: settings.schoolNameEn || '',
    schoolCode: settings.schoolCode || 'RSR-TBK-01',
    academicYear: settings.academicYear || '២០២៦-២០២៧',
    location: settings.location || '',
    phone: settings.phone || '',
    defaultPrintBlankRows: settings.defaultPrintBlankRows || 10,
    schoolLat: settings.schoolLat ?? 11.864255,
    schoolLng: settings.schoolLng ?? 105.739841,
    geofenceRadius: settings.geofenceRadius ?? 200,
    enforceGeofence: Boolean(settings.enforceGeofence),
    shiftSchedules: normalizeShiftSchedules(settings.shiftSchedules)
  });

  const updateShiftField = (shiftKey, field, val) => {
    setSchoolForm(prev => ({
      ...prev,
      shiftSchedules: {
        ...prev.shiftSchedules,
        [shiftKey]: {
          ...prev.shiftSchedules[shiftKey],
          [field]: field === 'graceMins' ? Math.max(0, Math.min(60, Number(val) || 0)) : val
        }
      }
    }));
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  // Process uploaded photo to standard 4:6 portrait JPEG
  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageTo4x6(file, { width: 400, height: 600, quality: 0.88 });
      setProfileForm(prev => ({ ...prev, photo: dataUrl }));
    } catch (err) {
      showToast(err?.message || 'មិនអាចបង្ហោះរូបភាពបានទេ', 'error');
    }
    e.target.value = '';
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) return;
    const all = getStoredTeachers();
    const newPassword = profileForm.newPassword.trim();
    if (newPassword) {
      try {
        await saveStaffAccount(all.find(t => t.id === user.id), newPassword);
      } catch (err) {
        showToast(err.message, 'error');
        return;
      }
    }
    const next = all.map(t => {
      if (t.id === user.id || t.username === user.username) {
        return {
          ...t,
          name: profileForm.name.trim(),
          englishName: profileForm.englishName.trim(),
          photo: profileForm.photo
        };
      }
      return t;
    });
    saveStoredTeachers(next);

    // Sync current user session
    const curRaw = localStorage.getItem('rsr_current_user');
    if (curRaw) {
      const cur = JSON.parse(curRaw);
      localStorage.setItem(
        'rsr_current_user',
        JSON.stringify({
          ...cur,
          name: profileForm.name.trim(),
          englishName: profileForm.englishName.trim(),
          photo: profileForm.photo
        })
      );
      window.dispatchEvent(new Event('rsr_current_user_updated'));
    }

    setProfileForm(prev => ({ ...prev, newPassword: '' }));
    showToast('បានរក្សាទុកព័ត៌មានគណនីផ្ទាល់ខ្លួនដោយជោគជ័យ!');
  };

  const handleSaveSchool = (e) => {
    e.preventDefault();
    saveSchoolSettings({
      ...schoolForm,
      defaultPrintBlankRows: Number(schoolForm.defaultPrintBlankRows) || 10,
      schoolLat: Number(schoolForm.schoolLat) || 11.864255,
      schoolLng: Number(schoolForm.schoolLng) || 105.739841,
      geofenceRadius: Math.max(20, Math.min(5000, Number(schoolForm.geofenceRadius) || 200)),
      enforceGeofence: Boolean(schoolForm.enforceGeofence),
      geofencePolicyStrict: true,
      locationConfigured: true,
      shiftPolicyV3: true,
      shiftSchedules: normalizeShiftSchedules(schoolForm.shiftSchedules)
    });
    showToast('បានរក្សាទុកការកំណត់សាលាដោយជោគជ័យ!');
  };

  const handleExportBackup = () => {
    const json = exportAllSchoolData();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RSR_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('បានទាញយកឯកសារ Backup រួចរាល់!');
  };

  const handleImportOldData = () => {
    if (!window.confirm('យកទិន្នន័យចាស់ដែលនៅក្នុង browser នេះ ដាក់ចូល Database មែនទេ?')) return;
    try {
      importOldBrowserData();
      showToast('បាននាំចូលទិន្នន័យចាស់រួចរាល់!');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm('ទិន្នន័យក្នុង Backup នឹងជំនួសទិន្នន័យដូចគ្នាដែលមានស្រាប់។ តើអ្នកចង់បន្តទេ?')) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        importAllSchoolData(String(ev.target.result));
        showToast('បានស្ដារទិន្នន័យពី Backup ដោយជោគជ័យ!');
      } catch (err) {
        showToast(err.message || 'ឯកសារ Backup មិនត្រឹមត្រូវទេ!', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {toast && (
        <div
          className={`fixed top-20 right-4 z-50 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150 ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* 1. Personal Profile Card */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#0B3673]" />
            <span>ព័ត៌មានគណនីផ្ទាល់ខ្លួន</span>
          </h3>
          <span className="text-[11px] font-sans font-bold text-slate-500">
            @{user?.username}
          </span>
        </div>

        <form onSubmit={handleSaveProfile} className="p-5 space-y-5">
          {/* 4x6 Photo */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative w-20 aspect-[4/6] rounded-xl overflow-hidden border-2 border-slate-200 bg-[#0B3673] flex items-center justify-center shrink-0 shadow-sm">
              {profileForm.photo ? (
                <img src={profileForm.photo} alt="Profile 4x6" className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl text-white">{isDirector ? '👑' : '👤'}</span>
              )}
              <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-bold">
                4x6
              </span>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <p className="text-xs sm:text-sm font-bold text-slate-800">រូបថតកាត 4 × 6</p>
              <p className="text-[11px] text-slate-500">
                ប្រព័ន្ធនឹងកាត់តម្រឹមទំហំ 4×6 ដោយស្វ័យប្រវត្តិ និងបង្ហាញលើ Header ភ្លាមៗ។
              </p>
              {isDeveloper ? (
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B3673] hover:bg-[#082856] text-white text-xs font-bold"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>ផ្លាស់ប្តូររូប</span>
                  </button>
                  {profileForm.photo && (
                    <button
                      type="button"
                      onClick={() => setProfileForm(p => ({ ...p, photo: null }))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>លុបរូប</span>
                    </button>
                  )}
                </div>
              ) : (
                <p className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>មានតែគណនី Developer ទើបអាចកែប្រែឈ្មោះ រូបភាព ឬលេខសម្ងាត់បាន</span>
                </p>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះភាសាខ្មែរ</label>
              <input
                type="text"
                required
                disabled={!isDeveloper}
                value={profileForm.name}
                onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-bold disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះភាសាអង់គ្លេស</label>
              <input
                type="text"
                disabled={!isDeveloper}
                value={profileForm.englishName}
                onChange={e => setProfileForm({ ...profileForm, englishName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-sans disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isDeveloper ? 'ប្តូរលេខសម្ងាត់ថ្មី (ទុកទទេបើមិនចង់ប្តូរ)' : 'លេខសម្ងាត់ (កែបានតែ Developer)'}
              </label>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                disabled={!isDeveloper}
                value={profileForm.newPassword}
                onChange={e => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                placeholder={isDeveloper ? 'យ៉ាងតិច ៨ តួ' : '••••••••'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-sans disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                ទំហំអក្សរក្នុងប្រព័ន្ធ
              </label>
              <div className="inline-flex bg-slate-100 p-1 rounded-xl gap-1">
                {[
                  { id: 'sm', label: 'តូច' },
                  { id: 'md', label: 'ធម្មតា' },
                  { id: 'lg', label: 'ធំ' }
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFontSizeChange(opt.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                      fontSize === opt.id ? 'bg-[#053463] text-white shadow-2xs' : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold border border-rose-200"
            >
              <LogOut className="w-4 h-4" />
              <span>ចាកចេញពីគណនី</span>
            </button>
            {isDeveloper && (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0B3673] hover:bg-[#082856] text-white text-xs sm:text-sm font-bold shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>រក្សាទុកគណនី</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {/* 2. Developer-Only School Settings (Director sees Read-Only Summary!) */}
      {isDeveloper ? (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <School className="w-4 h-4 text-[#0B3673]" />
              <span>ការកំណត់ព័ត៌មានសាលា (Developer)</span>
            </h3>
          </div>
          <form onSubmit={handleSaveSchool} className="p-5 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ឈ្មោះសាលា (ខ្មែរ)</label>
                <input
                  type="text"
                  value={schoolForm.schoolNameKh}
                  onChange={e => setSchoolForm({ ...schoolForm, schoolNameKh: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">School Name (English)</label>
                <input
                  type="text"
                  value={schoolForm.schoolNameEn}
                  onChange={e => setSchoolForm({ ...schoolForm, schoolNameEn: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-sans uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">លេខកូដសាលា (School Code)</label>
                <input
                  type="text"
                  value={schoolForm.schoolCode}
                  onChange={e => setSchoolForm({ ...schoolForm, schoolCode: e.target.value })}
                  placeholder="RSR-TBK-01"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-sans font-bold uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ឆ្នាំសិក្សា</label>
                <select
                  value={schoolForm.academicYear}
                  onChange={e => setSchoolForm({ ...schoolForm, academicYear: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-bold"
                >
                  {getSchoolYearOptions(settings.academicYear).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ទីតាំង / អាសយដ្ឋាន</label>
                <input
                  type="text"
                  value={schoolForm.location}
                  onChange={e => setSchoolForm({ ...schoolForm, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">លេខទូរស័ព្ទទំនាក់ទំនង</label>
                <input
                  type="text"
                  value={schoolForm.phone}
                  onChange={e => setSchoolForm({ ...schoolForm, phone: e.target.value })}
                  placeholder="ឧ. 012 345 678"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-sans"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ជួរដេកទទេអប្បបរមាពេល Print A4</label>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={schoolForm.defaultPrintBlankRows}
                  onChange={e => setSchoolForm({ ...schoolForm, defaultPrintBlankRows: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-sm font-bold"
                />
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-[#053463] mb-2">
                  ទីតាំង GPS សាលា & ព្រំដែនវត្តមាន (Geofence)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={schoolForm.schoolLat}
                      onChange={e => setSchoolForm({ ...schoolForm, schoolLat: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={schoolForm.schoolLng}
                      onChange={e => setSchoolForm({ ...schoolForm, schoolLng: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">ព្រំដែនអនុញ្ញាត (ម៉ែត្រ)</label>
                    <input
                      type="number"
                      min={20}
                      max={5000}
                      value={schoolForm.geofenceRadius}
                      onChange={e => setSchoolForm({ ...schoolForm, geofenceRadius: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-xs font-bold"
                    />
                  </div>
                </div>
                <label className="mt-2.5 inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={schoolForm.enforceGeofence}
                    onChange={e => setSchoolForm({ ...schoolForm, enforceGeofence: e.target.checked })}
                    className="w-4 h-4 rounded accent-[#053463]"
                  />
                  <span>អនុញ្ញាតឱ្យគ្រូចុះវត្តមានផ្ទាល់ខ្លួនតែក្នុងតំបន់សាលានេះប៉ុណ្ណោះ</span>
                </label>
              </div>

              {/* Exact Shift Schedule Editor (Developer Only) */}
              <div className="sm:col-span-2 pt-3 border-t border-slate-100 space-y-3">
                <p className="text-xs font-bold text-[#053463]">
                  ⏰ កំណត់ម៉ោងវេនបង្រៀនឱ្យច្បាស់លាស់ (ចន្ទ – សុក្រ)
                </p>
                {[
                  { id: 'morning', title: '☀️ វេនព្រឹក (7:30 – 10:30)', tone: 'bg-amber-50/70 border-amber-200' },
                  { id: 'afternoon', title: '🌆 វេនរសៀល-ល្ងាច (1:00 – 7:00)', tone: 'bg-indigo-50/70 border-indigo-200' }
                ].map(sh => {
                  const cfg = schoolForm.shiftSchedules?.[sh.id] || {};
                  return (
                    <div key={sh.id} className={`rounded-2xl border p-3 ${sh.tone} space-y-2`}>
                      <p className="text-xs font-bold text-slate-800">{sh.title}</p>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-emerald-700 mb-0.5">ម៉ោងចូល</label>
                          <input
                            type="time"
                            value={cfg.start || ''}
                            onChange={e => updateShiftField(sh.id, 'start', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-sans font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-indigo-700 mb-0.5">ម៉ោងចេញ</label>
                          <input
                            type="time"
                            value={cfg.end || ''}
                            onChange={e => updateShiftField(sh.id, 'end', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-300 bg-white text-xs font-sans font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-amber-700 mb-0.5">អនុគ្រោះ (នាទី)</label>
                          <input
                            type="number"
                            min={0}
                            max={60}
                            value={cfg.graceMins ?? 0}
                            onChange={e => updateShiftField(sh.id, 'graceMins', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-sans font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
                <p className="text-[11px] text-slate-600">
                  • <strong>ម៉ោងសិក្សាទាំង ៥ វគ្គ (ចន្ទ – សុក្រ)៖</strong> 7:30-10:30 • 1:00-3:00 • 3:00-5:00 • 5:00-6:00 • 6:00-7:00
                </p>
                <p className="text-[11px] text-slate-500">
                  • វេនពេញម៉ោង = {schoolForm.shiftSchedules?.morning?.start || '07:30'} – {schoolForm.shiftSchedules?.afternoon?.end || '19:00'} • មិនមានកំណត់ម៉ោងបិទមិនឱ្យចុះទេ (កំណត់ត្រឹម ១ ថ្ងៃ)។
                </p>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs"
              >
                <Save className="w-4 h-4" />
                <span>រក្សាទុកការកំណត់សាលា</span>
              </button>
            </div>
          </form>
        </section>
      ) : isDirector ? (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <School className="w-4 h-4 text-[#0B3673]" />
              <span>ព័ត៌មានសាលា & ទីតាំង GPS</span>
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-bold">
              🔒 មើលប៉ុណ្ណោះ (កែបានតែ Developer)
            </span>
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] text-slate-500">ឈ្មោះសាលា (ខ្មែរ)</p>
              <p className="font-bold text-[#053463] mt-0.5">{settings.schoolNameKh || '-'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] text-slate-500">School Name (English)</p>
              <p className="font-bold text-slate-800 font-sans mt-0.5">{settings.schoolNameEn || '-'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] text-slate-500">លេខកូដសាលា • ឆ្នាំសិក្សា</p>
              <p className="font-bold text-slate-800 mt-0.5 font-sans">
                {settings.schoolCode || 'RSR-TBK-01'} • <span className="font-khmer">{settings.academicYear || '២០២៦-២០២៧'}</span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-[11px] text-slate-500">ទីតាំង GPS & ព្រំដែនអនុញ្ញាត</p>
              <p className="font-bold text-emerald-700 font-mono mt-0.5">
                {Number(settings.schoolLat ?? 11.864255).toFixed(6)}, {Number(settings.schoolLng ?? 105.739841).toFixed(6)} ({settings.geofenceRadius ?? 200}m)
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 sm:col-span-2">
              <p className="text-[11px] text-slate-500">អាសយដ្ឋាន • ទូរស័ព្ទ</p>
              <p className="font-semibold text-slate-800 mt-0.5">
                {settings.location || '-'} {settings.phone ? `• ${settings.phone}` : ''}
              </p>
            </div>
            {(() => {
              const sc = normalizeShiftSchedules(settings.shiftSchedules);
              return (
                <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 sm:col-span-2 space-y-1">
                  <p className="text-[11px] font-bold text-[#053463]">⏰ ម៉ោងដំណើរការបង្រៀន (ចន្ទ – សុក្រ)</p>
                  <p className="text-xs font-sans font-semibold text-slate-700">
                    • <strong>ម៉ោងសិក្សាទាំង ៥ វគ្គ៖</strong> 7:30-10:30 • 1:00-3:00 • 3:00-5:00 • 5:00-6:00 • 6:00-7:00
                  </p>
                  <p className="text-xs font-sans font-semibold text-slate-700">
                    • <strong>វេនព្រឹក៖</strong> {sc.morning.start} – {sc.morning.end} • <strong>វេនរសៀល-ល្ងាច៖</strong> {sc.afternoon.start} – {sc.afternoon.end}
                  </p>
                  <p className="text-xs font-sans font-semibold text-slate-700">
                    • <strong>វេនពេញម៉ោង៖</strong> {sc.morning.start} – {sc.afternoon.end}
                  </p>
                </div>
              );
            })()}
          </div>
        </section>
      ) : null}

      {/* 3. Developer-Only Backup & Restore + Cloud Sync */}
      {isDeveloper && (
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <Database className="w-4 h-4 text-[#0B3673]" />
              <span>បម្រុងទុក & ស្ដារទិន្នន័យ (Backup / Restore)</span>
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className={`p-3 rounded-xl border ${sync.status === 'ok' && !sync.pending ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                <p>Database អនឡាញ (Supabase)</p>
                <p className="font-extrabold mt-0.5">
                  {sync.pending ? 'កំពុងរង់ចាំផ្ញើទិន្នន័យ...' : sync.status === 'ok' ? '✓ ទិន្នន័យបានរក្សាទុករួចហើយ' : 'មិនទាន់ភ្ជាប់បាន'}
                </p>
                {sync.lastSyncAt && (
                  <p className="mt-0.5">ចុងក្រោយ៖ {new Date(sync.lastSyncAt).toLocaleTimeString('en-GB')}</p>
                )}
              </div>
              <div className="p-3 rounded-xl bg-[#f4f7fb] border border-[#e3e9f2]">
                <p className="text-[#6b7280]">ទំហំទិន្នន័យ</p>
                <p className="font-extrabold text-[#053463] mt-0.5 font-sans">{(storageBytes() / 1048576).toFixed(2)} MB</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B3673] hover:bg-[#082856] text-white text-xs sm:text-sm font-bold shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>ទាញយក Backup (.json)</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs sm:text-sm font-bold"
              >
                <Upload className="w-4 h-4" />
                <span>ស្ដារទិន្នន័យពី Backup</span>
              </button>
              {hasOldBrowserData() && (
                <button
                  onClick={handleImportOldData}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold"
                >
                  <Upload className="w-4 h-4" />
                  <span>នាំចូលទិន្នន័យចាស់ពី browser នេះ</span>
                </button>
              )}
              <button
                onClick={syncNow}
                disabled={sync.status === 'syncing'}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                <span>Sync ឥឡូវនេះ</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={handleImportBackup}
              />
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 leading-relaxed flex gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">ចំណាំសំខាន់៖</p>
                <p>
                  ទិន្នន័យត្រូវបានរក្សាទុកក្នុង Database អនឡាញដោយស្វ័យប្រវត្តិ។ សូមទាញយក Backup រៀងរាល់សប្តាហ៍ទុកជាបម្រុង។
                  Backup មានព័ត៌មានសិស្ស សូមកុំផ្ញើឱ្យអ្នកដទៃ។ ឯកសារក្នុងបណ្ណាល័យ (PDF, Word) មិននៅក្នុង Backup នេះទេ។
                </p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
