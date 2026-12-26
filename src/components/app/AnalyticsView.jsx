import React, { useState, useMemo } from 'react';
import { BarChart3, Trophy, AlertTriangle, CheckCircle2, Clock, Printer, Phone } from 'lucide-react';
import {
  getTodayISO,
  formatKhmerYearMonth,
  getMonthlyAttendanceReport,
  computeClassRanking,
  getAttendanceSummaryForClasses,
  getStoredTeachingLogs,
  toKhmerNum
} from '../../data/schoolData';
import ExportButtons from './ExportButtons';
import SheetLetterhead from './SheetLetterhead';

export default function AnalyticsView({ isDirector, classes, teachers, dataVersion, onNavigate }) {
  const todayISO = getTodayISO();
  const [yearMonth, setYearMonth] = useState(() => todayISO.slice(0, 7));

  const analytics = useMemo(() => {
    const classAttendance = [];
    const leaderboard = [];
    const atRisk = [];

    classes.forEach(cls => {
      const attReport = getMonthlyAttendanceReport(cls, yearMonth);
      const totalPresent = attReport.rows.reduce((s, r) => s + r.present, 0);
      const totalRecorded = attReport.rows.reduce((s, r) => s + r.recorded, 0);
      const attRate = totalRecorded > 0 ? Math.round((totalPresent / totalRecorded) * 100) : null;
      classAttendance.push({ cls, attRate, days: attReport.dates.length });

      const ranking = computeClassRanking(cls, yearMonth);
      ranking.rows.forEach(r => {
        if (r.average !== null) {
          leaderboard.push({
            student: r.student,
            className: cls.name,
            classId: cls.id,
            average: r.average,
            maxScore: ranking.maxScore,
            pct: Math.round((r.average / ranking.maxScore) * 100),
            mention: r.mention
          });
        }
        const attRow = attReport.rows.find(x => x.student.id === r.student.id);
        const absences = attRow ? attRow.absent : 0;
        const lowScore = r.average !== null && r.average / ranking.maxScore < 0.5;
        if (absences >= 3 || lowScore) {
          atRisk.push({
            student: r.student,
            className: cls.name,
            classId: cls.id,
            absences,
            average: r.average,
            maxScore: ranking.maxScore,
            lowScore
          });
        }
      });
    });

    leaderboard.sort((a, b) => b.pct - a.pct);

    const allLogs = getStoredTeachingLogs();
    const compliance = classes.map(cls => {
      const todayAtt = getAttendanceSummaryForClasses([cls], todayISO);
      const rank = computeClassRanking(cls, yearMonth);
      const hasGrades = rank.rows.some(r => r.average !== null);
      const hasLessonLog = allLogs.some(l => l.classId === cls.id && String(l.dateISO || '').startsWith(yearMonth));
      return {
        cls,
        markedToday: todayAtt.markedClasses > 0,
        hasGrades,
        hasLessonLog
      };
    });

    return { classAttendance, topStudents: leaderboard.slice(0, 10), atRisk, compliance };
  }, [classes, yearMonth, todayISO, dataVersion]);

  return (
    <div className="space-y-4">
      {/* Month selector */}
      <div className="print-hide plp-card p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#053463]" />
          <h2 className="font-bold text-[#053463] text-sm sm:text-base">
            តាមដាន & វិភាគទិន្នន័យ — {formatKhmerYearMonth(yearMonth)}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={yearMonth}
            onChange={e => setYearMonth(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs font-bold"
          />
          <ExportButtons
            filename={`RSR_Analytics_${yearMonth}`}
            target="main.print-main"
          />
        </div>
      </div>

      {/* Print-Only Official Report Header */}
      <div className="hidden print:block pb-3">
        <SheetLetterhead
          titleKh={`របាយការណ៍តាមដាន & វិភាគទិន្នន័យប្រចាំ${formatKhmerYearMonth(yearMonth)}`}
          subtitleEn="School Analytics & Performance Report"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Class Attendance Rate Bar Chart */}
        <section className="plp-card p-5 space-y-3">
          <h3 className="font-bold text-[#053463] text-sm">អត្រាវត្តមានប្រចាំខែតាមថ្នាក់</h3>
          {analytics.classAttendance.length === 0 ? (
            <p className="text-xs text-[#6b7280] py-6 text-center">មិនទាន់មានទិន្នន័យ</p>
          ) : (
            <div className="space-y-3">
              {analytics.classAttendance.map(({ cls, attRate, days }) => (
                <div key={cls.id} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-800">{cls.name}</span>
                    <span className="text-[#053463] font-bold">
                      {attRate !== null ? `${toKhmerNum(attRate)}% (${toKhmerNum(days)} ថ្ងៃ)` : 'មិនទាន់កត់'}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#e8edf5] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        attRate === null
                          ? 'bg-slate-200'
                          : attRate >= 90
                            ? 'bg-emerald-500'
                            : attRate >= 75
                              ? 'bg-amber-400'
                              : 'bg-rose-500'
                      }`}
                      style={{ width: `${attRate ?? 0}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Top Performing Students Leaderboard (mirrors PLP Leaderboard!) */}
        <section className="plp-card p-5 space-y-3">
          <h3 className="font-bold text-[#053463] text-sm flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>សិស្សឆ្នើមប្រចាំខែ (Top 10)</span>
          </h3>
          {analytics.topStudents.length === 0 ? (
            <p className="text-xs text-[#6b7280] py-6 text-center">
              មិនទាន់មានពិន្ទុប្រចាំខែនេះនៅឡើយ (សូមបញ្ចូលក្នុងម៉ឺនុយ «ពិន្ទុ»)
            </p>
          ) : (
            <div className="divide-y divide-[#eef1f4] max-h-72 overflow-y-auto custom-scrollbar">
              {analytics.topStudents.map((item, idx) => (
                <div key={`${item.classId}-${item.student.id}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-extrabold shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-[#053463]'
                          : idx === 1
                            ? 'bg-slate-300 text-slate-900'
                            : idx === 2
                              ? 'bg-orange-200 text-orange-900'
                              : 'bg-[#eef3fa] text-[#053463]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate font-battambang">{item.student.name}</p>
                      <p className="text-[10px] text-[#6b7280]">{item.className}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-extrabold text-[#053463]">{item.average}/{item.maxScore}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${item.mention.color}`}>
                      {item.mention.letter}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Students Needing Attention */}
      <section className="plp-card p-5 space-y-3">
        <h3 className="font-bold text-[#053463] text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500" />
          <span>សិស្សត្រូវយកចិត្តទុកដាក់ (អវត្តមាន ≥ ៣ ដង ឬពិន្ទុ &lt; ៥០%)</span>
        </h3>
        {analytics.atRisk.length === 0 ? (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center font-semibold">
            ✓ គ្មានសិស្សស្ថិតក្នុងកម្រិតគួរព្រួយបារម្ភទេ
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {analytics.atRisk.map((item, i) => (
              <div key={i} className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-slate-900 font-battambang">{item.student.name} ({item.className})</p>
                  {item.student.parentPhone && (
                    <a
                      href={`tel:${item.student.parentPhone}`}
                      className="print-hide inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-sans font-bold shrink-0"
                      title={`ទូរស័ព្ទទៅអាណាព្យាបាល: ${item.student.parentPhone}`}
                    >
                      <Phone className="w-2.5 h-2.5" />
                      <span>ហៅ</span>
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  {item.absences >= 3 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                      អវត្តមាន {toKhmerNum(item.absences)} ដង
                    </span>
                  )}
                  {item.lowScore && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      មធ្យម {item.average}/{item.maxScore}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Director Compliance Tracker */}
      {isDirector && (
        <section className="plp-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#eef1f4]">
            <h3 className="font-bold text-[#053463] text-sm">តាមដានការបញ្ជូនរបាយការណ៍គ្រប់ថ្នាក់</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-[#f8fafd] border-b border-[#e8edf5] text-slate-600 font-bold">
                <tr>
                  <th className="py-2.5 px-4 text-left">ថ្នាក់រៀន</th>
                  <th className="py-2.5 px-3 text-left">គ្រូទទួលបន្ទុក</th>
                  <th className="py-2.5 px-3 text-center">វត្តមានថ្ងៃនេះ</th>
                  <th className="py-2.5 px-3 text-center">ពិន្ទុខែនេះ</th>
                  <th className="py-2.5 px-3 text-center">ខ្លឹមសារមេរៀន</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef1f4]">
                {analytics.compliance.map(({ cls, markedToday, hasGrades, hasLessonLog }) => (
                  <tr key={cls.id} className="hover:bg-[#f8fafd]">
                    <td className="py-2.5 px-4 font-bold text-[#053463]">
                      <button onClick={() => onNavigate('students', cls.id)} className="hover:underline">
                        {cls.name}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{cls.teacher || '—'}</td>
                    <td className="py-2.5 px-3 text-center"><CheckPill ok={markedToday} /></td>
                    <td className="py-2.5 px-3 text-center"><CheckPill ok={hasGrades} /></td>
                    <td className="py-2.5 px-3 text-center"><CheckPill ok={hasLessonLog} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {/* Print-Only Signature Footer */}
      <div className="hidden print:grid grid-cols-2 gap-8 pt-8 text-center text-xs font-battambang">
        <div>
          <p className="font-moul text-[#0B3673]">បានឃើញ និងឯកភាព</p>
          <p className="font-bold text-slate-700 mt-0.5">នាយកសាលា</p>
          <div className="h-14" />
          <p className="font-bold">រិន សារ៉ន</p>
        </div>
        <div>
          <p className="text-slate-600">ថ្ងៃទី........ ខែ........ ឆ្នាំ{toKhmerNum(new Date().getFullYear())}</p>
          <p className="font-bold text-[#0B3673] mt-0.5">អ្នករៀបចំរបាយការណ៍</p>
          <div className="h-14" />
          <p className="font-bold">...........................</p>
        </div>
      </div>
    </div>
  );
}

function CheckPill({ ok }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
      <CheckCircle2 className="w-3 h-3" /> រួចរាល់
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
      <Clock className="w-3 h-3" /> មិនទាន់
    </span>
  );
}
