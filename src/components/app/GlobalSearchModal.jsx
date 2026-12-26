import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, X, Users, School, UserCog, ArrowRight } from 'lucide-react';

export default function GlobalSearchModal({
  isOpen,
  onClose,
  isDirector,
  classes,
  teachers,
  pageTitles,
  onNavigate
}) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = Object.entries(pageTitles)
      .filter(([id]) => isDirector || !['classes', 'tuition', 'teachers'].includes(id))
      .filter(([_, label]) => !q || label.toLowerCase().includes(q))
      .slice(0, q ? 6 : 5)
      .map(([id, label]) => ({ type: 'page', id, label }));

    if (!q) return { pages, matchedClasses: [], matchedStudents: [], matchedTeachers: [] };

    const matchedClasses = classes
      .filter(c => String(c.name || '').toLowerCase().includes(q) || String(c.teacher || '').toLowerCase().includes(q))
      .slice(0, 5);

    const matchedStudents = [];
    classes.forEach(cls => {
      (cls.studentsList || []).forEach(st => {
        if (matchedStudents.length >= 8) return;
        if (
          String(st.name || '').toLowerCase().includes(q) ||
          String(st.englishName || '').toLowerCase().includes(q) ||
          String(st.parentPhone || '').toLowerCase().includes(q)
        ) {
          matchedStudents.push({ ...st, classId: cls.id, className: cls.name });
        }
      });
    });

    const matchedTeachers = isDirector
      ? teachers
          .filter(
            t =>
              String(t.name || '').toLowerCase().includes(q) ||
              String(t.englishName || '').toLowerCase().includes(q) ||
              String(t.username || '').toLowerCase().includes(q)
          )
          .slice(0, 5)
      : [];

    return { pages, matchedClasses, matchedStudents, matchedTeachers };
  }, [query, isDirector, classes, teachers, pageTitles]);

  const flatActions = useMemo(() => {
    const items = [];
    results.matchedStudents.forEach(st => items.push({ page: 'students', classId: st.classId }));
    results.matchedClasses.forEach(c => items.push({ page: 'students', classId: c.id }));
    results.matchedTeachers.forEach(() => items.push({ page: 'teachers', classId: null }));
    results.pages.forEach(p => items.push({ page: p.id, classId: null }));
    return items;
  }, [results]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!isOpen) return null;

  const go = (page, classId = null) => {
    onClose();
    onNavigate(page, classId);
  };

  const handleInputKeyDown = e => {
    if (flatActions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx(i => (i + 1) % flatActions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx(i => (i - 1 + flatActions.length) % flatActions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatActions[activeIdx] || flatActions[0];
      if (target) go(target.page, target.classId);
    }
  };

  const noResults = query.trim().length > 0 && flatActions.length === 0;

  return (
    <div className="print-hide fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-[#e8edf5] overflow-hidden z-10 animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#eef1f4]">
          <Search className="w-5 h-5 text-[#0a4a8a] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="ស្វែងរកសិស្ស, ថ្នាក់រៀន, គ្រូ ឬម៉ឺនុយ... (↑↓ Enter)"
            className="flex-1 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
          {noResults && (
            <div className="py-10 text-center text-slate-400 space-y-1">
              <Search className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-bold text-slate-600">រកមិនឃើញលទ្ធផលសម្រាប់ «{query.trim()}» ទេ</p>
              <p className="text-[11px]">សូមសាកល្បងពាក្យគន្លឹះផ្សេងទៀត (ឈ្មោះខ្មែរ, អង់គ្លេស ឬលេខទូរស័ព្ទ)</p>
            </div>
          )}
          {results.matchedStudents.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase text-[#6b7280]">សិស្ស</p>
              {results.matchedStudents.map((st, idx) => (
                <button
                  key={`${st.classId}-${st.id}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => go('students', st.classId)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition ${
                    activeIdx === idx ? 'bg-[#e6eef8] ring-1 ring-[#0a4a8a]/25' : 'hover:bg-[#e6eef8]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-bold text-slate-900">
                    <Users className="w-4 h-4 text-[#0077b6]" />
                    <span className="font-battambang">{st.name}</span>
                    <span className="text-[10px] font-normal text-[#6b7280]">({st.className})</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          {results.matchedClasses.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase text-[#6b7280]">ថ្នាក់រៀន</p>
              {results.matchedClasses.map((c, idx) => {
                const flatIdx = results.matchedStudents.length + idx;
                return (
                  <button
                    key={c.id}
                    onMouseEnter={() => setActiveIdx(flatIdx)}
                    onClick={() => go('students', c.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition ${
                      activeIdx === flatIdx ? 'bg-[#e6eef8] ring-1 ring-[#0a4a8a]/25' : 'hover:bg-[#e6eef8]'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-bold text-slate-900">
                      <School className="w-4 h-4 text-[#a21caf]" />
                      <span>{c.name}</span>
                      <span className="text-[10px] font-normal text-[#6b7280]">{c.teacher || ''}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}

          {results.matchedTeachers.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase text-[#6b7280]">គ្រូបង្រៀន</p>
              {results.matchedTeachers.map((t, idx) => {
                const flatIdx = results.matchedStudents.length + results.matchedClasses.length + idx;
                return (
                  <button
                    key={t.id}
                    onMouseEnter={() => setActiveIdx(flatIdx)}
                    onClick={() => go('teachers')}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition ${
                      activeIdx === flatIdx ? 'bg-[#e6eef8] ring-1 ring-[#0a4a8a]/25' : 'hover:bg-[#e6eef8]'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-bold text-slate-900">
                      <UserCog className="w-4 h-4 text-[#0284c7]" />
                      <span>{t.name}</span>
                      <span className="text-[10px] font-sans font-normal text-[#6b7280]">@{t.username}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}

          {results.pages.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[10px] font-bold uppercase text-[#6b7280]">ម៉ឺនុយ</p>
              {results.pages.map((p, idx) => {
                const flatIdx =
                  results.matchedStudents.length +
                  results.matchedClasses.length +
                  results.matchedTeachers.length +
                  idx;
                return (
                  <button
                    key={p.id}
                    onMouseEnter={() => setActiveIdx(flatIdx)}
                    onClick={() => go(p.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition ${
                      activeIdx === flatIdx ? 'bg-[#e6eef8] ring-1 ring-[#0a4a8a]/25' : 'hover:bg-[#e6eef8]'
                    }`}
                  >
                    <span className="font-bold text-[#053463]">{p.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
