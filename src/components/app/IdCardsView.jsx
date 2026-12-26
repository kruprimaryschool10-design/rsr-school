import React, { useState } from 'react';
import { Printer, CreditCard, Users, UserCog, Phone, Camera, CheckCircle2 } from 'lucide-react';
import { updateClassRecord, toKhmerNum } from '../../data/schoolData';
import { resizeImageTo4x6 } from '../../utils/imageUtils';
import ExportButtons from './ExportButtons';

export default function IdCardsView({ classes, teachers, settings, isDirector }) {
  const [cardType, setCardType] = useState(isDirector ? 'teachers' : 'students');
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [photoFilter, setPhotoFilter] = useState('all'); // 'all' | 'with' | 'missing'
  const [toast, setToast] = useState(null);

  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0] || null;
  const students = currentClass?.studentsList || [];
  const filteredStudents = students.filter(st => {
    if (photoFilter === 'with') return Boolean(st.photo);
    if (photoFilter === 'missing') return !st.photo;
    return true;
  });
  const missingPhotoCount = students.filter(st => !st.photo).length;
  const isLocked = currentClass?.status === 'locked' && !isDirector;

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleQuickStudentPhoto = async (st, file) => {
    if (!file || !currentClass || isLocked) return;
    try {
      const dataUrl = await resizeImageTo4x6(file, { width: 180, height: 270, quality: 0.74 });
      const nextList = students.map(s => (s.id === st.id ? { ...s, photo: dataUrl } : s));
      updateClassRecord({ ...currentClass, studentsList: nextList, currentStudents: nextList.length });
      showToast(`បានរក្សាទុករូប 4×6 សម្រាប់ «${st.name}»!`);
    } catch (err) {
      showToast(err?.message || 'មិនអាចបង្ហោះរូបបានទេ');
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="print-hide fixed bottom-20 lg:bottom-6 right-4 z-50 px-4 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="print-hide bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setCardType('students')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 ${
                cardType === 'students' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>កាតសិស្ស</span>
            </button>
            {isDirector && (
              <button
                onClick={() => setCardType('teachers')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 ${
                  cardType === 'teachers' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-600'
                }`}
              >
                <UserCog className="w-3.5 h-3.5" />
                <span>កាតគ្រូបង្រៀន</span>
              </button>
            )}
          </div>

          {cardType === 'students' && classes.length > 0 && (
            <>
              <select
                value={currentClass?.id || ''}
                onChange={e => setSelectedClassId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({toKhmerNum(c.studentsList?.length || 0)} នាក់)
                  </option>
                ))}
              </select>

              <select
                value={photoFilter}
                onChange={e => setPhotoFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
              >
                <option value="all">ទាំងអស់ ({toKhmerNum(students.length)})</option>
                <option value="with">មានរូប ({toKhmerNum(students.length - missingPhotoCount)})</option>
                <option value="missing">ខ្វះរូប ({toKhmerNum(missingPhotoCount)})</option>
              </select>
            </>
          )}
        </div>

        <ExportButtons
          filename={`RSR_IDCards_${cardType}`}
          orientation="portrait"
        />
      </div>

      {/* TEACHER ID CARDS */}
      {cardType === 'teachers' && isDirector && (
        <div className="print-sheet grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-3 print:gap-3">
          {teachers.map(t => (
            <div
              key={t.id}
              className="bg-white rounded-2xl overflow-hidden border-2 border-[#0B3673]/30 shadow-sm flex flex-col break-inside-avoid"
            >
              {/* Card Header */}
              <div className="bg-gradient-to-r from-[#0B3673] to-[#1757ad] text-white px-4 py-3.5 flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-white p-0.5 shrink-0">
                  <img src="./logo.png" alt="RSR" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0 flex-1 overflow-visible">
                  <p className="font-moul text-[11px] leading-[1.9] pt-0.5 pb-0.5 whitespace-nowrap">{settings.schoolNameKh}</p>
                  <p className="text-[8px] font-sans text-amber-300 font-bold tracking-wider uppercase whitespace-nowrap">
                    {settings.schoolNameEn}
                  </p>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex gap-3 items-center flex-1">
                <div className="w-16 aspect-[4/6] rounded-lg overflow-hidden border-2 border-[#0B3673]/20 bg-[#0B3673] flex items-center justify-center shrink-0">
                  {t.photo ? (
                    <img src={t.photo} alt={t.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl text-white">{t.isDirector ? '👑' : '👤'}</span>
                  )}
                </div>
                <div className="min-w-0 space-y-1 text-xs">
                  <span
                    className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      t.isDirector
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-blue-50 text-[#0B3673] border border-blue-200'
                    }`}
                  >
                    {t.classRole || 'គ្រូបង្រៀន'}
                  </span>
                  <p className="font-bold text-slate-900 text-sm truncate font-battambang">{t.name}</p>
                  {t.englishName && (
                    <p className="text-[10px] font-sans font-bold text-slate-500 uppercase truncate">
                      {t.englishName}
                    </p>
                  )}
                  <p className="text-[10px] font-sans text-slate-400">ID: {t.username}</p>
                </div>
              </div>

              {/* Card Footer */}
              <div className="bg-amber-400 text-[#0B3673] px-3 py-1.5 text-[10px] font-bold flex items-center justify-between">
                <span>កាតសម្គាល់បុគ្គលិក</span>
                <span>{settings.academicYear}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* STUDENT ID CARDS */}
      {cardType === 'students' && (
        students.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <CreditCard className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-bold text-slate-700 text-sm">
              ថ្នាក់ «{currentClass?.name || ''}» មិនទាន់មានសិស្សសម្រាប់បោះពុម្ពកាតទេ
            </p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs font-bold text-slate-500">
            គ្មានសិស្សត្រូវនឹងតម្រងនេះទេ
          </div>
        ) : (
          <div className="print-sheet grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-3 print:gap-3">
            {filteredStudents.map(st => {
              const realIdx = students.findIndex(s => s.id === st.id);
              const studentCode = `RSR-${String((realIdx >= 0 ? realIdx : 0) + 1).padStart(3, '0')}`;
              return (
                <div
                  key={st.id}
                  className="bg-white rounded-2xl overflow-hidden border-2 border-emerald-700/30 shadow-sm flex flex-col break-inside-avoid"
                >
                  <div className="bg-gradient-to-r from-[#0B3673] to-[#0f5298] text-white px-4 py-3.5 flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-white p-0.5 shrink-0">
                      <img src="./logo.png" alt="RSR" className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0 flex-1 overflow-visible">
                      <p className="font-moul text-[11px] leading-[1.9] pt-0.5 pb-0.5 whitespace-nowrap">{settings.schoolNameKh}</p>
                      <p className="text-[8px] font-sans text-amber-300 font-bold tracking-wider uppercase">
                        STUDENT ID CARD
                      </p>
                    </div>
                  </div>

                  <div className="p-4 flex gap-3 items-center flex-1">
                    <label
                      className={`group relative w-14 aspect-[4/6] rounded-lg overflow-hidden shrink-0 ${
                        st.photo
                          ? 'border-2 border-[#0B3673]/25 bg-white'
                          : 'border-2 border-dashed border-slate-300 bg-slate-50'
                      } ${isLocked ? '' : 'cursor-pointer'}`}
                      title={isLocked ? '' : 'ចុចដើម្បីបង្ហោះរូប 4×6'}
                    >
                      {st.photo ? (
                        <img src={st.photo} alt={st.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="w-full h-full flex flex-col items-center justify-center text-[9px] text-slate-400 text-center font-bold leading-tight">
                          <Camera className="w-3.5 h-3.5 mb-0.5" />
                          4×6
                        </span>
                      )}
                      {!isLocked && (
                        <>
                          <span className="print-hide absolute inset-0 bg-[#053463]/65 text-white text-[9px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                            ប្តូររូប
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={e => {
                              handleQuickStudentPhoto(st, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </>
                      )}
                    </label>
                    <div className="min-w-0 space-y-0.5 text-xs font-battambang">
                      <p className="font-bold text-slate-900 text-sm truncate">{st.name}</p>
                      {st.englishName && (
                        <p className="text-[10px] font-sans font-bold text-slate-500 uppercase truncate">
                          {st.englishName}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-700">
                        ថ្នាក់៖ <strong className="text-[#0B3673]">{currentClass?.name}</strong>
                      </p>
                      <p className="text-[10px] text-slate-600 font-sans font-semibold">
                        ភេទ៖ <span className="font-battambang">{st.gender}</span> • {studentCode}
                      </p>
                      {st.parentPhone && (
                        <p className="text-[10px] text-emerald-700 font-sans font-bold inline-flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5" /> {st.parentPhone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="bg-emerald-600 text-white px-3 py-1.5 text-[10px] font-bold flex items-center justify-between">
                    <span>កាតសិស្សផ្លូវការ</span>
                    <span>{settings.academicYear}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
