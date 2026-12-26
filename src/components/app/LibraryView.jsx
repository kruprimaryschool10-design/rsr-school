import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Library,
  Video,
  FileText,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  File as FileIcon,
  ExternalLink,
  Plus,
  Search,
  Trash2,
  X,
  Copy,
  Check,
  CheckCircle2,
  UploadCloud,
  Download,
  Eye,
  Lock,
  Globe,
  Link2,
  AlertCircle,
  Loader2
} from 'lucide-react';
import {
  getStoredLibrary,
  addLibraryItem,
  deleteLibraryItem,
  formatDisplayDate,
  toKhmerNum
} from '../../data/schoolData';
import {
  MAX_LIBRARY_FILE_BYTES,
  saveLibraryBlob,
  getLibraryBlob,
  deleteLibraryBlob,
  formatFileSize,
  classifyLibraryFile
} from '../../utils/libraryStore';

function extractYouTubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
      if (u.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

const FILE_META = {
  pdf: { label: 'PDF', icon: FileText, badge: 'bg-rose-50 text-rose-700 border-rose-200', iconBg: 'bg-rose-100 text-rose-700' },
  word: { label: 'Word', icon: FileText, badge: 'bg-blue-50 text-[#053463] border-blue-200', iconBg: 'bg-blue-100 text-[#053463]' },
  excel: { label: 'Excel', icon: FileSpreadsheet, badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', iconBg: 'bg-emerald-100 text-emerald-700' },
  ppt: { label: 'PowerPoint', icon: Presentation, badge: 'bg-orange-50 text-orange-700 border-orange-200', iconBg: 'bg-orange-100 text-orange-700' },
  image: { label: 'រូបភាព', icon: ImageIcon, badge: 'bg-violet-50 text-violet-700 border-violet-200', iconBg: 'bg-violet-100 text-violet-700' },
  other: { label: 'ឯកសារផ្សេងៗ', icon: FileIcon, badge: 'bg-slate-100 text-slate-700 border-slate-200', iconBg: 'bg-slate-200 text-slate-700' },
  book: { label: 'PDF / សៀវភៅ', icon: FileText, badge: 'bg-teal-50 text-teal-700 border-teal-200', iconBg: 'bg-teal-100 text-teal-700' },
  worksheet: { label: 'ឯកសារ', icon: FileText, badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', iconBg: 'bg-indigo-100 text-indigo-700' },
  video: { label: 'វីដេអូ', icon: Video, badge: 'bg-amber-50 text-amber-800 border-amber-200', iconBg: 'bg-amber-100 text-amber-800' },
  link: { label: 'តំណភ្ជាប់', icon: Link2, badge: 'bg-sky-50 text-sky-700 border-sky-200', iconBg: 'bg-sky-100 text-sky-700' }
};

function getItemKind(item) {
  if (item.hasBlob && item.fileKind) return item.fileKind;
  if (item.fileName) return classifyLibraryFile(item.fileName, item.mimeType);
  return item.type || 'link';
}

export default function LibraryView({ user, dataVersion }) {
  const fileInputRef = useRef(null);
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'pdf' | 'word' | 'office' | 'image' | 'other' | 'link'
  const [scopeFilter, setScopeFilter] = useState('all'); // 'all' | 'mine' | 'school'
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [uploadTab, setUploadTab] = useState('file'); // 'file' | 'link'
  const [dragActive, setDragActive] = useState(false);
  const [pickedFile, setPickedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null); // { title, kind, url, fileName, isObjectUrl }
  const [copiedId, setCopiedId] = useState(null);
  const [toast, setToast] = useState(null); // { msg, tone }

  const [form, setForm] = useState({
    title: '',
    subject: '',
    gradeLabel: '',
    description: '',
    visibility: 'private', // default strictly personal!
    linkType: 'link',
    url: ''
  });

  useEffect(() => {
    return () => {
      if (previewDoc?.isObjectUrl && previewDoc?.url) {
        URL.revokeObjectURL(previewDoc.url);
      }
    };
  }, [previewDoc]);

  const showToast = (msg, tone = 'success') => {
    setToast({ msg, tone });
    setTimeout(() => setToast(null), 2800);
  };

  const allItems = useMemo(() => getStoredLibrary(), [dataVersion]);

  // Privacy logic:
  // - Teacher/Director/Developer ONLY sees their own private files + files shared to 'school' (or legacy public items without ownerId).
  const visibleItems = useMemo(() => {
    return allItems.filter(item => {
      if (!item.ownerId) return true; // legacy school link (e.g., PLP)
      if (item.ownerId === user?.id) return true;
      return item.visibility === 'school';
    });
  }, [allItems, user?.id]);

  const myStats = useMemo(() => {
    const mine = visibleItems.filter(x => x.ownerId && x.ownerId === user?.id);
    const totalBytes = mine.reduce((sum, x) => sum + Number(x.fileSize || 0), 0);
    return { count: mine.length, bytes: totalBytes };
  }, [visibleItems, user?.id]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleItems.filter(item => {
      if (scopeFilter === 'mine' && item.ownerId !== user?.id) return false;
      if (scopeFilter === 'school' && item.visibility === 'private') return false;

      const kind = getItemKind(item);
      if (typeFilter === 'pdf' && kind !== 'pdf' && kind !== 'book') return false;
      if (typeFilter === 'word' && kind !== 'word') return false;
      if (typeFilter === 'office' && kind !== 'excel' && kind !== 'ppt') return false;
      if (typeFilter === 'image' && kind !== 'image') return false;
      if (typeFilter === 'other' && kind !== 'other' && kind !== 'worksheet') return false;
      if (typeFilter === 'link' && kind !== 'link' && kind !== 'video') return false;

      if (!q) return true;
      return (
        String(item.title || '').toLowerCase().includes(q) ||
        String(item.fileName || '').toLowerCase().includes(q) ||
        String(item.subject || '').toLowerCase().includes(q) ||
        String(item.gradeLabel || '').toLowerCase().includes(q) ||
        String(item.description || '').toLowerCase().includes(q)
      );
    });
  }, [visibleItems, typeFilter, scopeFilter, searchQuery, user?.id]);

  const handleSelectFile = (file) => {
    if (!file) return;
    if (file.size > MAX_LIBRARY_FILE_BYTES) {
      showToast(`ឯកសារធំពេក (${formatFileSize(file.size)}) — អតិបរមា 25 MB`, 'error');
      return;
    }
    setPickedFile(file);
    if (!form.title.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setForm(prev => ({ ...prev, title: baseName || file.name }));
    }
  };

  const resetForm = () => {
    setPickedFile(null);
    setForm({
      title: '',
      subject: '',
      gradeLabel: '',
      description: '',
      visibility: 'private',
      linkType: 'link',
      url: ''
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    if (uploadTab === 'file') {
      if (!pickedFile) {
        showToast('សូមជ្រើសរើសឯកសារ PDF, Word ឬឯកសារផ្សេងៗជាមុនសិន!', 'error');
        return;
      }
      const title = form.title.trim() || pickedFile.name;
      const fileKind = classifyLibraryFile(pickedFile.name, pickedFile.type);
      const id = `lib-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setSaving(true);
      try {
        await saveLibraryBlob(id, pickedFile, user.id);
        addLibraryItem({
          id,
          title,
          type: fileKind,
          fileKind,
          fileName: pickedFile.name,
          mimeType: pickedFile.type || 'application/octet-stream',
          fileSize: pickedFile.size || 0,
          hasBlob: true,
          subject: form.subject.trim() || 'ទូទៅ',
          gradeLabel: form.gradeLabel.trim() || '',
          description: form.description.trim(),
          visibility: form.visibility,
          ownerId: user?.id || null,
          ownerName: user?.name || ''
        });
        resetForm();
        setIsFormOpen(false);
        showToast(
          form.visibility === 'private'
            ? 'បានរក្សាទុកជាឯកសារផ្ទាល់ខ្លួនរួចរាល់!'
            : 'បានរក្សាទុក និងចែករំលែកក្នុងសាលារួចរាល់!'
        );
      } catch (err) {
        showToast(err?.message || 'មិនអាចរក្សាទុកឯកសារបានទេ', 'error');
      } finally {
        setSaving(false);
      }
      return;
    }

    // External link / YouTube video mode
    if (!form.title.trim() || !form.url.trim()) return;
    addLibraryItem({
      title: form.title.trim(),
      type: form.linkType,
      url: form.url.trim(),
      hasBlob: false,
      subject: form.subject.trim() || 'ទូទៅ',
      gradeLabel: form.gradeLabel.trim() || '',
      description: form.description.trim(),
      visibility: form.visibility,
      ownerId: user?.id || null,
      ownerName: user?.name || ''
    });
    resetForm();
    setIsFormOpen(false);
    showToast('បានបន្ថែមតំណភ្ជាប់ទៅក្នុងបណ្ណាល័យ!');
  };

  const handleOpenBlob = async (item, mode = 'view') => {
    setBusyId(item.id);
    try {
      const rec = await getLibraryBlob(item.id, item.ownerId);
      if (!rec?.blob) {
        showToast('រកមិនឃើញឯកសារដើមក្នុងឧបករណ៍នេះទេ (អាចត្រូវបានលុប ឬបញ្ចូលពីឧបករណ៍ផ្សេង)', 'error');
        return;
      }
      const objectUrl = URL.createObjectURL(rec.blob);
      const kind = getItemKind(item);

      if (mode === 'view' && (kind === 'pdf' || kind === 'image')) {
        if (previewDoc?.isObjectUrl && previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
        setPreviewDoc({
          title: item.title,
          fileName: item.fileName || rec.fileName,
          kind,
          url: objectUrl,
          isObjectUrl: true
        });
        return;
      }

      // Download Word / Excel / PowerPoint / Other files with original filename
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = item.fileName || rec.fileName || item.title || 'document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
      showToast(`បានទាញយក «${item.fileName || item.title}»!`);
    } catch (err) {
      showToast(err?.message || 'មិនអាចបើកឯកសារបានទេ', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`តើអ្នកពិតជាចង់លុបឯកសារ «${item.title}» មែនទេ?`)) return;
    if (item.hasBlob) await deleteLibraryBlob(item.id, item.ownerId);
    deleteLibraryItem(item.id);
    showToast('បានលុបឯកសារចេញពីបណ្ណាល័យ!');
  };

  const handleCopy = (item) => {
    const text = `📚 ${item.title}\n${item.url}`;
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(item.id);
    showToast('បានចម្លងតំណភ្ជាប់រួចរាល់!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const closePreview = () => {
    if (previewDoc?.isObjectUrl && previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    setPreviewDoc(null);
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`fixed top-20 right-4 z-[1200] text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold ${
            toast.tone === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
          }`}
        >
          {toast.tone === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="plp-card p-3.5 space-y-2.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* File Type Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: 'all', label: 'ទាំងអស់' },
              { id: 'pdf', label: 'PDF' },
              { id: 'word', label: 'Word' },
              { id: 'office', label: 'Excel / PPT' },
              { id: 'image', label: 'រូបភាព' },
              { id: 'other', label: 'ផ្សេងៗ' },
              { id: 'link', label: 'តំណភ្ជាប់' }
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 whitespace-nowrap ${
                  typeFilter === t.id ? 'bg-[#053463] text-white' : 'bg-[#f4f7fb] text-slate-600 hover:bg-[#e6eef8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search + Upload Button */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 lg:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="ស្វែងរកឈ្មោះឯកសារ..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] text-xs focus:bg-white focus:outline-none focus:border-[#053463]"
              />
            </div>
            <button
              onClick={() => setIsFormOpen(v => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold shrink-0 whitespace-nowrap shadow-xs"
            >
              {isFormOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{isFormOpen ? 'បិទ' : 'បញ្ចូលឯកសារ'}</span>
            </button>
          </div>
        </div>

        {/* Privacy Scope Tabs + Personal Storage Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
          <div className="inline-flex bg-slate-100 p-0.5 rounded-xl font-bold">
            {[
              { id: 'all', label: 'ឯកសារទាំងអស់' },
              { id: 'mine', label: 'ឯកសារផ្ទាល់ខ្លួនខ្ញុំ' },
              { id: 'school', label: 'ចែករំលែកក្នុងសាលា' }
            ].map(s => (
              <button
                key={s.id}
                onClick={() => setScopeFilter(s.id)}
                className={`px-2.5 py-1 rounded-lg transition whitespace-nowrap ${
                  scopeFilter === s.id ? 'bg-white text-[#053463] shadow-2xs' : 'text-slate-600'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
            <Lock className="w-3 h-3" />
            <span>
              ឯកសារខ្ញុំ៖ {toKhmerNum(myStats.count)} ឯកសារ • {formatFileSize(myStats.bytes)}
            </span>
          </span>
        </div>
      </div>

      {/* Upload File / Link Form */}
      {isFormOpen && (
        <form onSubmit={handleSubmit} className="plp-card p-4 sm:p-5 space-y-3.5 border-2 border-[#053463]/20 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex bg-slate-100 p-0.5 rounded-xl font-bold text-[11px]">
              <button
                type="button"
                onClick={() => setUploadTab('file')}
                className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition ${
                  uploadTab === 'file' ? 'bg-[#053463] text-white shadow-2xs' : 'text-slate-600'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>បញ្ចូលឯកសារ (PDF / Word / ផ្សេងៗ)</span>
              </button>
              <button
                type="button"
                onClick={() => setUploadTab('link')}
                className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition ${
                  uploadTab === 'link' ? 'bg-[#053463] text-white shadow-2xs' : 'text-slate-600'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>តំណភ្ជាប់ / វីដេអូ</span>
              </button>
            </div>

            {/* Privacy Toggle */}
            <div className="inline-flex bg-slate-100 p-0.5 rounded-xl font-bold text-[11px]">
              <button
                type="button"
                onClick={() => setForm(p => ({ ...p, visibility: 'private' }))}
                className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 transition ${
                  form.visibility === 'private' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                }`}
              >
                <Lock className="w-3 h-3" />
                <span>ផ្ទាល់ខ្លួន</span>
              </button>
              <button
                type="button"
                onClick={() => setForm(p => ({ ...p, visibility: 'school' }))}
                className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 transition ${
                  form.visibility === 'school' ? 'bg-[#0d5ea8] text-white' : 'text-slate-600'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>ចែករំលែកសាលា</span>
              </button>
            </div>
          </div>

          {uploadTab === 'file' ? (
            <div
              onDragOver={e => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={e => {
                e.preventDefault();
                setDragActive(false);
                handleSelectFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
                dragActive
                  ? 'border-[#053463] bg-blue-50/70'
                  : pickedFile
                    ? 'border-emerald-400 bg-emerald-50/40'
                    : 'border-slate-300 bg-[#f8fafd] hover:border-[#053463]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={e => handleSelectFile(e.target.files?.[0])}
              />
              {pickedFile ? (
                <div className="space-y-1">
                  <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600" />
                  <p className="font-bold text-[#053463] text-sm break-all">{pickedFile.name}</p>
                  <p className="text-[11px] text-slate-500">
                    ទំហំ៖ <strong>{formatFileSize(pickedFile.size)}</strong> • ចុចដើម្បីប្តូរឯកសារផ្សេង
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <UploadCloud className="w-9 h-9 mx-auto text-[#0d5ea8]" />
                  <p className="font-bold text-[#053463] text-xs sm:text-sm">
                    ចុចជ្រើសរើស ឬអូសឯកសារមកទម្លាក់ទីនេះ
                  </p>
                  <p className="text-[11px] text-slate-500">
                    គាំទ្រ PDF, Word (.doc/.docx), Excel, PowerPoint, រូបភាព, ZIP, TXT — អតិបរមា 25 MB / ឯកសារ
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="url"
                required
                value={form.url}
                onChange={e => setForm({ ...form, url: e.target.value })}
                placeholder="https://... (Google Drive, YouTube, គេហទំព័រ)"
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-sans"
              />
              <select
                value={form.linkType}
                onChange={e => setForm({ ...form, linkType: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
              >
                <option value="link">តំណភ្ជាប់គេហទំព័រ</option>
                <option value="video">វីដេអូមេរៀន (YouTube)</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="ចំណងជើងឯកសារ (បំពេញស្វ័យប្រវត្តិពីឈ្មោះឯកសារ)"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] font-bold"
            />
            <input
              type="text"
              value={form.subject}
              onChange={e => setForm({ ...form, subject: e.target.value })}
              placeholder="មុខវិជ្ជា / ផ្នែក (ឧ. កិច្ចតែងការ, ភាសាខ្មែរ)"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd]"
            />
            <input
              type="text"
              value={form.gradeLabel}
              onChange={e => setForm({ ...form, gradeLabel: e.target.value })}
              placeholder="ថ្នាក់ / ប្រភេទ (ស្រេចចិត្ត)"
              className="px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd]"
            />
          </div>

          <textarea
            rows={2}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="កំណត់ចំណាំខ្លី (ស្រេចចិត្ត)..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#f8fafd] resize-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10.5px] text-slate-500">
              {form.visibility === 'private'
                ? '🔒 មានតែអ្នកម្នាក់គត់ដែលអាចមើល និងទាញយកឯកសារនេះបាន។'
                : '🌐 លោកគ្រូ អ្នកគ្រូផ្សេងទៀតក្នុងសាលាអាចមើលឯកសារនេះបាន។'}
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold shadow-xs"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកក្នុងបណ្ណាល័យ'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Documents Grid */}
      {filtered.length === 0 ? (
        <div className="plp-card p-10 text-center text-[#6b7280] space-y-2.5">
          <Library className="w-11 h-11 mx-auto text-slate-300" />
          <p className="text-sm font-bold text-[#053463]">មិនទាន់មានឯកសារក្នុងផ្នែកនេះទេ</p>
          <p className="text-xs text-slate-500">
            ចុចប៊ូតុង <strong>«+ បញ្ចូលឯកសារ»</strong> ដើម្បីរក្សាទុកឯកសារ PDF, Word, Excel, PowerPoint ឬឯកសារផ្ទាល់ខ្លួនរបស់អ្នក។
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(item => {
            const kind = getItemKind(item);
            const meta = FILE_META[kind] || FILE_META.other;
            const Icon = meta.icon;
            const isOwner = !item.ownerId || item.ownerId === user?.id;
            const canDelete = item.ownerId && item.ownerId === user?.id;
            const embedUrl = kind === 'video' ? extractYouTubeEmbedUrl(item.url) : null;
            const canInlinePreview = item.hasBlob && (kind === 'pdf' || kind === 'image');

            return (
              <div key={item.id} className="plp-card p-4 flex flex-col justify-between gap-3 hover:shadow-md transition">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.badge}`}>
                        <Icon className="w-3 h-3" /> {meta.label}
                      </span>
                      {item.ownerId && (
                        <span
                          className={`inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded-full border ${
                            item.visibility === 'private'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-blue-50 text-[#0d5ea8] border-blue-200'
                          }`}
                        >
                          {item.visibility === 'private' ? <Lock className="w-2.5 h-2.5" /> : <Globe className="w-2.5 h-2.5" />}
                          {item.visibility === 'private' ? 'ផ្ទាល់ខ្លួន' : 'សាលា'}
                        </span>
                      )}
                    </div>
                    {canDelete && (
                      <button
                        onClick={() => handleDelete(item)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition"
                        title="លុបឯកសារ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-start gap-2.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">{item.title}</h3>
                      <p className="text-[11px] text-[#0a4a8a] font-semibold mt-0.5 truncate">
                        {item.subject || 'ទូទៅ'}
                        {item.gradeLabel ? ` • ${item.gradeLabel}` : ''}
                      </p>
                    </div>
                  </div>

                  {(item.fileName || item.fileSize || item.createdAt) && (
                    <p className="text-[10.5px] text-slate-500 font-sans truncate">
                      {item.fileName ? `${item.fileName} • ` : ''}
                      {item.fileSize ? `${formatFileSize(item.fileSize)} • ` : ''}
                      {item.createdAt ? formatDisplayDate(item.createdAt.slice(0, 10)) : ''}
                      {!isOwner && item.ownerName ? ` • ${item.ownerName}` : ''}
                    </p>
                  )}

                  {item.description && (
                    <p className="text-xs text-[#6b7280] line-clamp-2">{item.description}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2 border-t border-[#eef1f4]">
                  {item.hasBlob ? (
                    <>
                      {canInlinePreview && (
                        <button
                          disabled={busyId === item.id}
                          onClick={() => handleOpenBlob(item, 'view')}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] disabled:opacity-60 text-white text-xs font-bold"
                        >
                          {busyId === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                          <span>មើល</span>
                        </button>
                      )}
                      <button
                        disabled={busyId === item.id}
                        onClick={() => handleOpenBlob(item, 'download')}
                        className={`${canInlinePreview ? 'px-3 bg-[#f4f7fb] hover:bg-[#e6eef8] text-[#053463] border border-[#e3e9f2]' : 'flex-1 bg-[#053463] hover:bg-[#0a4a8a] text-white'} inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-bold disabled:opacity-60`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>ទាញយក</span>
                      </button>
                    </>
                  ) : embedUrl ? (
                    <button
                      onClick={() => setPreviewDoc({ title: item.title, kind: 'video', url: embedUrl, isObjectUrl: false })}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#053463] text-xs font-bold"
                    >
                      <Video className="w-3.5 h-3.5" /> មើលវីដេអូ
                    </button>
                  ) : (
                    <>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> បើកមើល
                      </a>
                      <button
                        onClick={() => handleCopy(item)}
                        className="p-2 rounded-xl bg-[#f4f7fb] hover:bg-[#e6eef8] text-[#053463] border border-[#e3e9f2]"
                        title="ចម្លងតំណភ្ជាប់"
                      >
                        {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App Preview Modal (PDF / Image / Video) */}
      {previewDoc && (
        <div className="fixed inset-0 z-[1150] flex items-center justify-center p-2 sm:p-4 bg-slate-900/80 backdrop-blur-xs">
          <div className="fixed inset-0" onClick={closePreview} />
          <div className="relative bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl z-10 flex flex-col max-h-[92vh]">
            <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-slate-100 shrink-0">
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-[#053463] truncate">{previewDoc.title}</h3>
                {previewDoc.fileName && <p className="text-[10.5px] text-slate-500 truncate">{previewDoc.fileName}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {previewDoc.isObjectUrl && (
                  <a
                    href={previewDoc.url}
                    download={previewDoc.fileName || previewDoc.title}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ទាញយក</span>
                  </a>
                )}
                <button onClick={closePreview} className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {previewDoc.kind === 'video' ? (
              <div className="aspect-video bg-black">
                <iframe src={previewDoc.url} title={previewDoc.title} className="w-full h-full" allowFullScreen />
              </div>
            ) : previewDoc.kind === 'image' ? (
              <div className="p-4 bg-slate-900/95 overflow-auto flex items-center justify-center flex-1">
                <img src={previewDoc.url} alt={previewDoc.title} className="max-w-full max-h-[78vh] object-contain rounded-lg" />
              </div>
            ) : (
              <iframe src={previewDoc.url} title={previewDoc.title} className="w-full h-[78vh] bg-slate-100 border-0" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
