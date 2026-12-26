import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Lock,
  Unlock,
  Users,
  CalendarCheck,
  X,
  CheckCircle2,
  School,
  MapPin,
  Clock,
  LayoutGrid,
  List,
  ArrowRightLeft
} from 'lucide-react';
import {
  getClassCurriculum,
  getCurriculumLabel,
  addClassRecord,
  updateClassRecord,
  deleteClassRecord,
  SCHOOL_CLASS_SLOTS,
  getTodayISO,
  getAttendanceSummaryForClasses,
  toKhmerNum
} from '../../data/schoolData';

export default function ClassesView({ classes, teachers, onNavigate }) {
  const [curriculumFilter, setCurriculumFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [searchQuery, setSearchQuery] = useState('');
  const todayISO = getTodayISO();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [classToDelete, setClassToDelete] = useState(null);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteForm, setPromoteForm] = useState({ sourceId: '', targetId: '', mode: 'move' });
  const [toast, setToast] = useState(null);

  const handleOpenPromote = () => {
    const src = classes.find(c => (c.studentsList?.length || 0) > 0) || classes[0];
    const tgt = classes.find(c => c.id !== src?.id);
    setPromoteForm({ sourceId: src?.id || '', targetId: tgt?.id || '', mode: 'move' });
    setPromoteOpen(true);
  };

  const handleConfirmPromote = e => {
    e.preventDefault();
    const src = classes.find(c => c.id === promoteForm.sourceId);
    const tgt = classes.find(c => c.id === promoteForm.targetId);
    if (!src || !tgt || src.id === tgt.id) return;
    const srcStudents = src.studentsList || [];
    if (srcStudents.length === 0) return;

    const cloned = srcStudents.map((s, idx) => ({
      ...s,
      id: promoteForm.mode === 'copy' ? `st-${Date.now()}-${idx}` : s.id
    }));
    const nextTargetList = [...(tgt.studentsList || []), ...cloned];
    updateClassRecord({ ...tgt, studentsList: nextTargetList, currentStudents: nextTargetList.length });
    if (promoteForm.mode === 'move') {
      updateClassRecord({ ...src, studentsList: [], currentStudents: 0 });
    }
    setPromoteOpen(false);
    showToast(
      `បាន${promoteForm.mode === 'move' ? 'តម្លើង/ផ្ទេរ' : 'ចម្លង'}សិស្ស ${toKhmerNum(cloned.length)} នាក់ ពី «${src.name}» ទៅ «${tgt.name}»!`
    );
  };

  const [form, setForm] = useState({
    curriculum: 'khmer',
    name: '',
    subName: '',
    room: 'បន្ទប់ A-01',
    shift: 'ព្រឹក',
    timeLabel: '7:30-10:30',
    courseBook: '',
    capacity: 30,
    teacher: 'គ្មានគ្រូបង្រៀន',
    status: 'active'
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const counts = useMemo(() => {
    const khmer = classes.filter(c => getClassCurriculum(c) === 'khmer').length;
    const foreign = classes.filter(c => getClassCurriculum(c) === 'foreign').length;
    const computer = classes.filter(c => getClassCurriculum(c) === 'computer').length;
    return { all: classes.length, khmer, foreign, computer };
  }, [classes]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return classes.filter(c => {
      const curr = getClassCurriculum(c);
      if (curriculumFilter !== 'all' && curr !== curriculumFilter) return false;
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.subName || '').toLowerCase().includes(q) ||
        String(c.teacher || '').toLowerCase().includes(q) ||
        String(c.room || '').toLowerCase().includes(q)
      );
    });
  }, [classes, curriculumFilter, searchQuery]);

  const openAddModal = () => {
    setEditingClass(null);
    setForm({
      curriculum: curriculumFilter === 'all' ? 'khmer' : curriculumFilter,
      name: '',
      subName: '',
      room: 'បន្ទប់ A-01',
      shift: 'ព្រឹក',
      timeLabel: '7:30-10:30',
      courseBook: '',
      capacity: 30,
      teacher: 'គ្មានគ្រូបង្រៀន',
      status: 'active'
    });
    setModalOpen(true);
  };

  const openEditModal = (cls) => {
    setEditingClass(cls);
    const matchedTeacher = teachers.find(
      t => cls.teacher && (t.name === cls.teacher || cls.teacher.includes(t.name))
    );
    setForm({
      curriculum: getClassCurriculum(cls),
      name: cls.name || '',
      subName: cls.subName || '',
      room: cls.room || 'បន្ទប់ A-01',
      shift: cls.shift || 'ព្រឹក',
      timeLabel: cls.timeLabel || (cls.shift === 'រសៀល' ? '1:00-3:00' : '7:30-10:30'),
      courseBook: cls.courseBook || '',
      capacity: cls.capacity || 30,
      teacher: matchedTeacher ? matchedTeacher.name : 'គ្មានគ្រូបង្រៀន',
      status: cls.status || 'active'
    });
    setModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const teacherObj = teachers.find(t => t.name === form.teacher);
    const teacherFields = teacherObj
      ? {
          teacher: teacherObj.name,
          teacherId: teacherObj.id,
          teacherUsername: teacherObj.username
        }
      : {
          teacher: 'គ្មានគ្រូបង្រៀន',
          teacherId: null,
          teacherUsername: null
        };

    if (editingClass) {
      updateClassRecord({
        ...editingClass,
        name: form.name.trim(),
        subName: form.subName.trim(),
        room: form.room.trim(),
        shift: form.shift,
        timeLabel: form.timeLabel || '',
        courseBook: form.courseBook.trim(),
        capacity: Number(form.capacity) || 30,
        status: form.status,
        ...teacherFields
      });
      showToast(`បានកែប្រែថ្នាក់ «${form.name.trim()}» ដោយជោគជ័យ!`);
    } else {
      addClassRecord(
        {
          name: form.name.trim(),
          subName: form.subName.trim() || getCurriculumLabel(form.curriculum),
          room: form.room.trim(),
          shift: form.shift,
          timeLabel: form.timeLabel || '',
          courseBook: form.courseBook.trim(),
          capacity: Number(form.capacity) || 30,
          status: form.status,
          ...teacherFields
        },
        form.curriculum
      );
      showToast(`បានបង្កើតថ្នាក់ថ្មី «${form.name.trim()}» ដោយជោគជ័យ!`);
    }
    setModalOpen(false);
  };

  const handleToggleLock = (cls) => {
    const nextStatus = cls.status === 'locked' ? 'active' : 'locked';
    updateClassRecord({ ...cls, status: nextStatus });
    showToast(
      nextStatus === 'locked'
        ? `បានចាក់សោថ្នាក់ «${cls.name}»`
        : `បានបើកដំណើរការថ្នាក់ «${cls.name}» ឡើងវិញ`
    );
  };

  const handleConfirmDelete = () => {
    if (!classToDelete) return;
    deleteClassRecord(classToDelete);
    showToast(`បានលុបថ្នាក់ «${classToDelete.name}» រួចរាល់`);
    setClassToDelete(null);
  };

  const tabs = [
    { id: 'all', label: 'ទាំងអស់', count: counts.all },
    { id: 'khmer', label: 'ភាសាខ្មែរ', count: counts.khmer },
    { id: 'foreign', label: 'ភាសាបរទេស', count: counts.foreign },
    { id: 'computer', label: 'កុំព្យូទ័រ', count: counts.computer }
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Toolbar: Curriculum Tabs + Search + Add Button */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setCurriculumFilter(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition shrink-0 flex items-center gap-1.5 ${
                curriculumFilter === t.id
                  ? 'bg-[#0B3673] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                  curriculumFilter === t.id ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                }`}
              >
                {toKhmerNum(t.count)}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកថ្នាក់ ឬឈ្មោះគ្រូ..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none text-xs sm:text-sm"
            />
          </div>
          <div className="hidden sm:inline-flex bg-slate-100 p-1 rounded-xl shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition ${viewMode === 'grid' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-500'}`}
              title="បង្ហាញជាកាត"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition ${viewMode === 'table' ? 'bg-white text-[#0B3673] shadow-2xs' : 'text-slate-500'}`}
              title="បង្ហាញជាតារាង"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          {classes.length >= 2 && (
            <button
              onClick={handleOpenPromote}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition shrink-0"
              title="តម្លើងថ្នាក់សិស្សទាំងអស់"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span className="hidden sm:inline">តម្លើងថ្នាក់</span>
            </button>
          )}
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">បង្កើតថ្នាក់ថ្មី</span>
            <span className="sm:hidden">បង្កើត</span>
          </button>
        </div>
      </div>

      {/* Classes Grid or Table View */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
          <School className="w-12 h-12 mx-auto text-slate-300" />
          <p className="text-sm font-bold text-slate-600">
            {searchQuery.trim()
              ? 'មិនមានថ្នាក់រៀនត្រូវនឹងការស្វែងរកទេ'
              : 'មិនទាន់មានថ្នាក់រៀនក្នុងផ្នែកនេះនៅឡើយទេ'}
          </p>
          {!searchQuery.trim() && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>បង្កើតថ្នាក់ថ្មី</span>
              </button>
            </div>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4 text-left">ថ្នាក់រៀន</th>
                <th className="py-3 px-3 text-left">កម្មវិធី</th>
                <th className="py-3 px-3 text-left">គ្រូទទួលបន្ទុក</th>
                <th className="py-3 px-3 text-center">សិស្ស</th>
                <th className="py-3 px-3 text-center">វត្តមានថ្ងៃនេះ</th>
                <th className="py-3 px-3 text-center">ស្ថានភាព</th>
                <th className="py-3 px-4 text-right">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(cls => {
                const count = cls.studentsList?.length || 0;
                const att = getAttendanceSummaryForClasses([cls], todayISO);
                const isLocked = cls.status === 'locked';
                return (
                  <tr key={cls.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{cls.name}</div>
                      <div className="text-[11px] text-slate-500">{cls.room || '—'} • វេន{cls.shift || 'ព្រឹក'}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{getCurriculumLabel(getClassCurriculum(cls))}</td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{cls.teacher || 'មិនទាន់ចាត់តាំង'}</td>
                    <td className="py-3 px-3 text-center font-bold">{toKhmerNum(count)}/{toKhmerNum(cls.capacity || 30)}</td>
                    <td className="py-3 px-3 text-center">
                      {count === 0 ? (
                        <span className="text-slate-400">—</span>
                      ) : att.markedClasses > 0 ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          ✓ {toKhmerNum(att.rate)}%
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          មិនទាន់កត់
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {isLocked ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">🔒 ចាក់សោ</span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#0B3673] border border-blue-200">សកម្ម</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => onNavigate('students', cls.id)} className="px-2.5 py-1 rounded-lg bg-[#0B3673] text-white text-xs font-bold">សិស្ស</button>
                        <button onClick={() => onNavigate('attendance', cls.id)} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700"><CalendarCheck className="w-3.5 h-3.5" /></button>
                        <button onClick={() => openEditModal(cls)} className="p-1.5 rounded-lg bg-slate-100 text-slate-700"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => setClassToDelete(cls)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600" title="លុបថ្នាក់"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(cls => {
            const curr = getClassCurriculum(cls);
            const count = cls.studentsList?.length || 0;
            const cap = cls.capacity || 30;
            const pct = Math.min(100, Math.round((count / cap) * 100));
            const att = getAttendanceSummaryForClasses([cls], todayISO);
            const isLocked = cls.status === 'locked';
            const hasTeacher = cls.teacher && cls.teacher !== 'គ្មានគ្រូបង្រៀន';
            const isDirectorTeaching = hasTeacher && teachers.some(t => t.isDirector && (t.name === cls.teacher || cls.teacher.includes(t.name)));

            const currColor =
              curr === 'foreign'
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : curr === 'computer'
                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                  : 'bg-blue-50 text-[#0B3673] border-blue-200';

            return (
              <div
                key={cls.id}
                className={`bg-white rounded-2xl border shadow-xs hover:shadow-md transition flex flex-col justify-between p-4 sm:p-5 ${
                  isLocked ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200/90'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${currColor}`}>
                          {getCurriculumLabel(curr)}
                        </span>
                        {count > 0 && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              att.markedClasses > 0
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {att.markedClasses > 0 ? `✓ ${toKhmerNum(att.rate)}%` : 'មិនទាន់កត់'}
                          </span>
                        )}
                        {isLocked && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                            🔒 ចាក់សោ
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base truncate">{cls.name}</h3>
                      {cls.subName && (
                        <p className="text-[11px] text-slate-500 truncate">{cls.subName}</p>
                      )}
                    </div>

                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-xl border shrink-0 ${
                        count > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      {toKhmerNum(count)}/{toKhmerNum(cap)}
                    </span>
                  </div>

                  {/* Teacher & Room Meta */}
                  <div className="space-y-1.5 text-xs">
                    <div
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                        hasTeacher
                          ? isDirectorTeaching
                            ? 'bg-amber-50 border-amber-200 text-amber-900'
                            : 'bg-blue-50/60 border-blue-100 text-slate-800'
                          : 'bg-slate-50 border-dashed border-slate-300 text-slate-400'
                      }`}
                    >
                      <span className="text-[11px] text-slate-500">គ្រូទទួលបន្ទុក</span>
                      <span className="font-bold truncate max-w-[160px]">
                        {isDirectorTeaching ? `👑 ${cls.teacher}` : cls.teacher || 'មិនទាន់ចាត់តាំង'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-slate-500 px-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {cls.room || '—'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        វេន{cls.shift || 'ព្រឹក'}
                      </span>
                    </div>
                  </div>

                  {/* Occupancy bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-500">
                      <span>អត្រាសិស្ស</span>
                      <span className="font-bold text-slate-700">{toKhmerNum(pct)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct >= 90 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5">
                  <button
                    onClick={() => onNavigate('students', cls.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#0B3673] hover:bg-[#082856] text-white text-xs font-bold transition"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>បញ្ជីសិស្ស</span>
                  </button>
                  <button
                    onClick={() => onNavigate('attendance', cls.id)}
                    className="px-2.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
                    title="កត់វត្តមាន"
                  >
                    <CalendarCheck className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEditModal(cls)}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                    title="កែប្រែ & ចាត់តាំងគ្រូ"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleToggleLock(cls)}
                    className={`px-2.5 py-2 rounded-xl transition ${
                      isLocked
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                    }`}
                    title={isLocked ? 'បើកដំណើរការថ្នាក់' : 'ចាក់សោថ្នាក់'}
                  >
                    {isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setClassToDelete(cls)}
                    className="px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                    title="លុបថ្នាក់"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT CLASS MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setModalOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">
                {editingClass ? `កែប្រែថ្នាក់ «${editingClass.name}»` : 'បង្កើតថ្នាក់រៀនថ្មី'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs sm:text-sm">
              {!editingClass && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">កម្មវិធីសិក្សា</label>
                  <select
                    value={form.curriculum}
                    onChange={e => setForm({ ...form, curriculum: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-semibold"
                  >
                    <option value="khmer">ភាសាខ្មែរ</option>
                    <option value="foreign">ភាសាបរទេស</option>
                    <option value="computer">កុំព្យូទ័រ</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    ឈ្មោះថ្នាក់ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="ឧ. ថ្នាក់ទី៣"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">កម្រិត / ឈ្មោះបន្ថែម</label>
                  <input
                    type="text"
                    value={form.subName}
                    onChange={e => setForm({ ...form, subName: e.target.value })}
                    placeholder="ឧ. ថ្នាក់ទី 3-ក"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ចាត់តាំងគ្រូទទួលបន្ទុក (រួមទាំងនាយកសាលា)
                </label>
                <select
                  value={form.teacher}
                  onChange={e => setForm({ ...form, teacher: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-semibold"
                >
                  <option value="គ្មានគ្រូបង្រៀន">-- មិនទាន់ចាត់តាំង --</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.isDirector ? `👑 ${t.name} (នាយកសាលា • គ្រូបង្រៀន)` : t.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-500 mt-1">
                  * ពេលជ្រើសគ្រូ ថ្នាក់នេះនឹងបង្ហាញភ្លាមៗនៅក្នុងគណនីរបស់គ្រូនោះ។
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">បន្ទប់</label>
                  <input
                    type="text"
                    value={form.room}
                    onChange={e => setForm({ ...form, room: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">វេនសិក្សា</label>
                  <select
                    value={form.shift}
                    onChange={e => setForm({ ...form, shift: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none"
                  >
                    <option value="ព្រឹក">ព្រឹក</option>
                    <option value="រសៀល">រសៀល</option>
                    <option value="ពេញម៉ោង">ពេញម៉ោង</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ចំនួនអតិបរមា</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={form.capacity}
                    onChange={e => setForm({ ...form, capacity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ម៉ោងបង្រៀន (ចន្ទ – សុក្រ)</label>
                  <select
                    value={form.timeLabel}
                    onChange={e => {
                      const v = e.target.value;
                      const slot = SCHOOL_CLASS_SLOTS.find(s => s.label === v);
                      setForm({
                        ...form,
                        timeLabel: v,
                        ...(slot ? { shift: slot.shift === 'morning' ? 'ព្រឹក' : 'រសៀល' } : {})
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-sans font-bold"
                  >
                    {SCHOOL_CLASS_SLOTS.map(s => (
                      <option key={s.id} value={s.label}>
                        {s.label} ({s.display})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Course book / សៀវភៅ</label>
                  <input
                    type="text"
                    value={form.courseBook}
                    onChange={e => setForm({ ...form, courseBook: e.target.value })}
                    placeholder="ឧ. P5 / P4"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0B3673] focus:outline-none font-sans"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center gap-2.5 justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#0B3673] hover:bg-[#082856] text-white font-bold shadow-sm"
                >
                  រក្សាទុក
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {classToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setClassToDelete(null)} />
          <div className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl z-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">បញ្ជាក់ការលុបថ្នាក់</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                តើអ្នកប្រាកដថាចង់លុបថ្នាក់ <strong>«{classToDelete.name}»</strong> មែនទេ?
              </p>
              {(classToDelete.studentsList?.length || 0) > 0 && (
                <p className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 mt-2">
                  ⚠️ ថ្នាក់នេះមានសិស្ស {toKhmerNum(classToDelete.studentsList.length)} នាក់។ ការលុបថ្នាក់នឹងលុបបញ្ជីសិស្សក្នុងថ្នាក់នេះដែរ។
                </p>
              )}
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setClassToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                លុបចេញ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk End-of-Year Class Promotion Modal */}
      {promoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={() => setPromoteOpen(false)} />
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-amber-600" />
                <span>តម្លើងថ្នាក់ / ផ្ទេរសិស្សទាំងថ្នាក់</span>
              </h3>
              <button onClick={() => setPromoteOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              ប្រើសម្រាប់តម្លើងសិស្សទាំងអស់ទៅថ្នាក់បន្ទាប់ពេលចូលឆ្នាំសិក្សាថ្មី។
            </p>
            <form onSubmit={handleConfirmPromote} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">ពីថ្នាក់ (ប្រភព)</label>
                <select
                  value={promoteForm.sourceId}
                  onChange={e => setPromoteForm({ ...promoteForm, sourceId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({toKhmerNum(c.studentsList?.length || 0)} នាក់)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">ទៅថ្នាក់ (គោលដៅ)</label>
                <select
                  value={promoteForm.targetId}
                  onChange={e => setPromoteForm({ ...promoteForm, targetId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({toKhmerNum(c.studentsList?.length || 0)} នាក់)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPromoteForm({ ...promoteForm, mode: 'move' })}
                  className={`py-2 px-3 rounded-xl border font-bold text-center ${
                    promoteForm.mode === 'move'
                      ? 'bg-[#e6eef8] border-[#053463] text-[#053463]'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  ផ្ទេរចេញ (Move)
                </button>
                <button
                  type="button"
                  onClick={() => setPromoteForm({ ...promoteForm, mode: 'copy' })}
                  className={`py-2 px-3 rounded-xl border font-bold text-center ${
                    promoteForm.mode === 'copy'
                      ? 'bg-[#e6eef8] border-[#053463] text-[#053463]'
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  ចម្លងទុក (Copy)
                </button>
              </div>
              {promoteForm.sourceId === promoteForm.targetId && (
                <p className="text-rose-600 font-bold">សូមជ្រើសរើសថ្នាក់ប្រភព និងថ្នាក់គោលដៅខុសគ្នា។</p>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPromoteOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  បោះបង់
                </button>
                <button
                  type="submit"
                  disabled={
                    promoteForm.sourceId === promoteForm.targetId ||
                    (classes.find(c => c.id === promoteForm.sourceId)?.studentsList?.length || 0) === 0
                  }
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-bold"
                >
                  បញ្ជាក់តម្លើងថ្នាក់
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
