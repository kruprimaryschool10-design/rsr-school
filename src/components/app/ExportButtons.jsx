import React, { useState } from 'react';
import { Printer, FileDown, ImageDown, Loader2 } from 'lucide-react';
import { printDocument, downloadAsPDF, downloadAsPNG } from '../../utils/exportDoc';

export default function ExportButtons({
  filename = 'RSR_Document',
  target = null,
  orientation = 'portrait',
  paperSize = 'a4',
  compact = false,
  showPng = true,
  showPdf = true,
  onDone = null,
  onError = null
}) {
  const [busy, setBusy] = useState(null); // 'print' | 'pdf' | 'png' | null

  const run = async kind => {
    if (busy) return;
    setBusy(kind);
    try {
      if (kind === 'print') {
        await printDocument(target, { orientation, paperSize, title: filename });
        if (onDone) onDone('បានបើកផ្ទាំងបោះពុម្ពរួចរាល់!');
      } else if (kind === 'pdf') {
        await downloadAsPDF(filename, target, { orientation, paperSize });
        if (onDone) onDone('បានទាញយកឯកសារ PDF រួចរាល់!');
      } else {
        await downloadAsPNG(filename, target, { orientation, paperSize });
        if (onDone) onDone('បានទាញយករូបភាព PNG រួចរាល់!');
      }
    } catch (err) {
      console.error(`Export ${kind} failed:`, err);
      const msg = err?.message || 'មិនអាចបោះពុម្ព ឬទាញយកឯកសារបានទេ';
      if (onError) onError(msg);
      else alert(msg);
    } finally {
      setBusy(null);
    }
  };

  const pad = compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs';

  return (
    <div className="print-hide inline-flex items-center gap-1.5 shrink-0 flex-wrap">
      <button
        type="button"
        disabled={Boolean(busy)}
        onClick={() => run('print')}
        className={`inline-flex items-center gap-1.5 ${pad} rounded-xl bg-[#053463] hover:bg-[#084482] disabled:opacity-60 text-white border border-[#053463] font-bold shadow-xs transition whitespace-nowrap`}
        title="បោះពុម្ពឯកសារ A4 (ឬ Save as PDF)"
      >
        {busy === 'print' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Printer className="w-3.5 h-3.5" />}
        <span>បោះពុម្ព</span>
      </button>
      {showPdf && (
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => run('pdf')}
          className={`inline-flex items-center gap-1.5 ${pad} rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 border border-rose-200 font-bold shadow-2xs transition whitespace-nowrap`}
          title="ទាញយកជាឯកសារ PDF"
        >
          {busy === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
          <span>PDF</span>
        </button>
      )}
      {showPng && (
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => run('png')}
          className={`inline-flex items-center gap-1.5 ${pad} rounded-xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 text-emerald-700 border border-emerald-200 font-bold shadow-2xs transition whitespace-nowrap`}
          title="ទាញយកជារូបភាព PNG"
        >
          {busy === 'png' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageDown className="w-3.5 h-3.5" />}
          <span>PNG</span>
        </button>
      )}
    </div>
  );
}
