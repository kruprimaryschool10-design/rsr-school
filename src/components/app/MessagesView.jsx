import React, { useState, useMemo } from 'react';
import { MessageSquare, Send, CheckCircle2, Clock, Trash2, Reply, KeyRound } from 'lucide-react';
import {
  getStoredMessages,
  addMessage,
  replyToMessage,
  deleteMessage,
  formatDisplayDate,
  toKhmerNum
} from '../../data/schoolData';

const CAT_META = {
  leave: { label: 'សុំច្បាប់', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  supply: { label: 'ស្នើសុំសម្ភារៈ', cls: 'bg-blue-50 text-[#053463] border-blue-200' },
  feedback: { label: 'មតិកែលម្អ', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  general: { label: 'សំណួរទូទៅ', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
};

export default function MessagesView({ user, isDirector, dataVersion, onNavigate }) {
  const [form, setForm] = useState({ category: 'leave', subject: '', body: '' });
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'resolved'
  const [replyDrafts, setReplyDrafts] = useState({});
  const [toast, setToast] = useState(null);

  const allMessages = useMemo(() => getStoredMessages(), [dataVersion]);
  const roleMessages = isDirector
    ? allMessages
    : allMessages.filter(m => m.senderId === user?.id || m.senderName === user?.name);
  const pendingCount = roleMessages.filter(m => m.status !== 'resolved').length;
  const resolvedCount = roleMessages.length - pendingCount;
  const visibleMessages = roleMessages.filter(m => {
    if (statusFilter === 'pending') return m.status !== 'resolved';
    if (statusFilter === 'resolved') return m.status === 'resolved';
    return true;
  });

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleSend = e => {
    e.preventDefault();
    if (!form.subject.trim() || !form.body.trim()) return;
    addMessage({
      senderId: user?.id,
      senderName: user?.name || 'គ្រូបង្រៀន',
      category: form.category,
      subject: form.subject,
      body: form.body
    });
    setForm({ category: 'leave', subject: '', body: '' });
    showToast('បានផ្ញើសារ/សំណើជូនលោកនាយករួចរាល់!');
  };

  const handleReply = msg => {
    const text = (replyDrafts[msg.id] || '').trim();
    if (!text) return;
    replyToMessage(msg.id, { reply: text, status: 'resolved', repliedBy: user?.name || 'នាយកសាលា' });
    setReplyDrafts(p => ({ ...p, [msg.id]: '' }));
    showToast('បានឆ្លើយតប និងសម្គាល់ដោះស្រាយរួច!');
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {toast && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-in slide-in-from-top-3 duration-150">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Composer (Teachers send requests/feedback to Director) */}
      <form onSubmit={handleSend} className="plp-card p-5 space-y-3 text-xs">
        <h3 className="font-bold text-[#053463] text-sm flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#0a4a8a]" />
          <span>{isDirector ? 'ផ្ញើសារ ឬកំណត់ចំណាំផ្ទៃក្នុង' : 'ផ្ញើសារ / សំណើសុំច្បាប់ជូនលោកនាយក'}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
          >
            <option value="leave">សុំច្បាប់ឈប់សម្រាក</option>
            <option value="supply">ស្នើសុំសម្ភារៈបង្រៀន</option>
            <option value="feedback">មតិកែលម្អ</option>
            <option value="general">សំណួរទូទៅ</option>
          </select>
          <input
            type="text"
            required
            value={form.subject}
            onChange={e => setForm({ ...form, subject: e.target.value })}
            placeholder="ប្រធានបទ / ចំណងជើង..."
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
          />
        </div>
        <textarea
          rows={3}
          required
          value={form.body}
          onChange={e => setForm({ ...form, body: e.target.value })}
          placeholder="សរសេរខ្លឹមសារសំណើ ឬមតិយោបល់..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#f8fafd] resize-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white font-bold"
          >
            <Send className="w-3.5 h-3.5" /> ផ្ញើសារ
          </button>
        </div>
      </form>

      {/* Messages List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs font-bold text-[#6b7280]">
            បញ្ជីសារ & សំណើ ({toKhmerNum(visibleMessages.length)})
          </p>
          <div className="inline-flex bg-white border border-[#e3e9f2] p-0.5 rounded-xl text-[11px] font-bold">
            {[
              { id: 'all', label: `ទាំងអស់ (${toKhmerNum(roleMessages.length)})` },
              { id: 'pending', label: `រង់ចាំ (${toKhmerNum(pendingCount)})` },
              { id: 'resolved', label: `រួចរាល់ (${toKhmerNum(resolvedCount)})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg transition ${
                  statusFilter === tab.id ? 'bg-[#053463] text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {visibleMessages.length === 0 ? (
          <div className="plp-card p-10 text-center text-[#6b7280] space-y-2">
            <MessageSquare className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-xs font-bold">មិនទាន់មានសារ ឬសំណើនៅឡើយទេ</p>
          </div>
        ) : (
          visibleMessages.map(msg => {
            const cat = CAT_META[msg.category] || CAT_META.general;
            return (
              <div key={msg.id} className="plp-card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cat.cls}`}>
                        {cat.label}
                      </span>
                      {msg.status === 'resolved' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> បានឆ្លើយតប
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" /> រង់ចាំការឆ្លើយតប
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm">{msg.subject}</h4>
                    <p className="text-[11px] text-[#6b7280]">
                      ពី៖ <strong>{msg.senderName}</strong> • {formatDisplayDate(String(msg.createdAt || '').slice(0, 10))}
                    </p>
                  </div>
                  {(isDirector || msg.senderId === user?.id) && (
                    <button
                      onClick={() => deleteMessage(msg.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {msg.body}
                </p>

                {msg.reply && (
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1">
                    <p className="font-bold text-emerald-800 flex items-center gap-1">
                      <Reply className="w-3.5 h-3.5" /> ចម្លើយពី {msg.repliedBy}៖
                    </p>
                    <p className="text-slate-800">{msg.reply}</p>
                  </div>
                )}

                {isDirector && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#eef1f4]">
                    {String(msg.senderId || '').startsWith('forgot-') && onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('teachers')}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold shrink-0"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>បើក «គណនីគ្រូ»</span>
                      </button>
                    )}
                    <input
                      type="text"
                      value={replyDrafts[msg.id] || ''}
                      onChange={e => setReplyDrafts(p => ({ ...p, [msg.id]: e.target.value }))}
                      placeholder="សរសេរចម្លើយតប..."
                      className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs"
                    />
                    <button
                      onClick={() => handleReply(msg)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                    >
                      ឆ្លើយតប
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
