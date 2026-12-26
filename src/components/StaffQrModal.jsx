import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ImageDown, Loader2, Printer, QrCode, ShieldAlert } from 'lucide-react';
import { ModalWrapper } from './Modals';
import { cancelStaffQr, issueStaffQr } from '../services/cloudSession';
import { qrImage } from '../utils/qrCode';
import { downloadElementAsPNG, printDocument } from '../utils/exportDoc';

/**
 * Sign-in QR of one staff member. The database keeps only a fingerprint of the code, so a code can be
 * shown once; showing it again means making a new one, which stops the old one.
 */
export default function StaffQrModal({ teacher, auto = false, onClose }) {
  const [image, setImage] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const cardRef = useRef(null);
  const startedRef = useRef(false);

  const run = useCallback(async action => {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (err) {
      setMessage(err?.message || 'មានបញ្ហា។ សូមព្យាយាមម្តងទៀត។');
    } finally {
      setBusy(false);
    }
  }, []);

  const create = useCallback(() => run(async () => setImage(qrImage(await issueStaffQr(teacher.id)))), [run, teacher.id]);

  useEffect(() => {
    if (!auto || startedRef.current) return;
    startedRef.current = true;
    create();
  }, [auto, create]);

  const filename = `RSR_QR_${teacher.englishName || teacher.name}`;
  const button = 'flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition inline-flex items-center justify-center gap-1.5 disabled:opacity-50';

  return (
    <ModalWrapper title="QR ចូលគណនី" isOpen onClose={onClose}>
      <div className="space-y-4 text-center">
        {image ? (
          <>
            <div ref={cardRef} className="mx-auto bg-white border border-slate-200 rounded-2xl p-4" style={{ width: 260 }}>
              <img src="./logo.png" alt="RSR" className="mx-auto" style={{ width: 48, height: 48 }} />
              <p className="font-bold text-[#0B3673] text-base" style={{ lineHeight: 1.9 }}>{teacher.name}</p>
              <p className="font-sans text-xs text-slate-500">{teacher.englishName}</p>
              <img src={image} alt="QR ចូលគណនី" className="mx-auto mt-3" style={{ width: 200, height: 200 }} />
              <p className="mt-2 text-xs text-slate-600" style={{ lineHeight: 1.9 }}>QR ចូលគណនី • សូមរក្សាជាសម្ងាត់</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs text-left leading-relaxed flex gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>អ្នកណាមាន QR នេះ អាចចូលគណនីនេះបាន។ សូមទាញយក ហើយផ្ញើឱ្យតែម្ចាស់គណនី។ QR នេះបង្ហាញតែម្តងគត់។</span>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => run(() => downloadElementAsPNG(filename, cardRef.current))} className={`${button} bg-emerald-600 hover:bg-emerald-700 text-white`}>
                <ImageDown className="w-4 h-4" /> ទាញយករូប
              </button>
              <button type="button" disabled={busy} onClick={() => run(() => printDocument(cardRef.current, { title: filename }))} className={`${button} bg-[#053463] hover:bg-[#084482] text-white`}>
                <Printer className="w-4 h-4" /> បោះពុម្ព
              </button>
            </div>
          </>
        ) : busy ? (
          <div className="py-10 flex flex-col items-center gap-2 text-[#0B3673] text-xs">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span>សូមរង់ចាំ...</span>
          </div>
        ) : (
          <>
            <QrCode className="w-12 h-12 mx-auto text-[#0B3673]" />
            <p className="font-bold text-slate-800">{teacher.name}</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              បើបង្កើត QR ថ្មី QR ចាស់នឹងឈប់ប្រើបាន ហើយឧបករណ៍ដែលបានចូលរួចនឹងត្រូវចូលម្តងទៀត។
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => run(async () => {
                  await cancelStaffQr(teacher.id);
                  setMessage('បានបិទ QR ហើយ។ គណនីនេះនៅតែអាចចូលដោយលេខសម្ងាត់។');
                })}
                className={`${button} bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200`}
              >
                បិទ QR ចាស់
              </button>
              <button type="button" onClick={create} className={`${button} bg-[#053463] hover:bg-[#084482] text-white`}>
                បង្កើត QR ថ្មី
              </button>
            </div>
          </>
        )}
        {message && <p className="text-xs font-bold text-slate-700 leading-relaxed">{message}</p>}
      </div>
    </ModalWrapper>
  );
}
