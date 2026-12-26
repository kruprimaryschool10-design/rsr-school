import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ImageUp, Loader2 } from 'lucide-react';
import { ModalWrapper } from './Modals';
import { signInWithQr } from '../services/cloudSession';

const CAMERA_ERRORS = {
  NotAllowedError: 'មិនទាន់អនុញ្ញាតឱ្យប្រើកាមេរ៉ាទេ។ សូមអនុញ្ញាតកាមេរ៉ាក្នុង Browser រួចបើកម្តងទៀត ឬជ្រើសរូប QR ខាងក្រោម។',
  NotFoundError: 'ឧបករណ៍នេះគ្មានកាមេរ៉ាទេ។ សូមជ្រើសរូប QR ខាងក្រោម។',
  NotReadableError: 'កម្មវិធីផ្សេងកំពុងប្រើកាមេរ៉ា។ សូមបិទវា រួចបើកម្តងទៀត។'
};

/** Reads a QR code from a video frame or a picture, scaled down to `max` pixels. Returns its text or ''. */
function readFrame(jsQR, canvas, source, width, height, max) {
  const scale = Math.min(1, max / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(data, canvas.width, canvas.height)?.data || '';
}

function Scanner({ onLoginSuccess }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const successRef = useRef(onLoginSuccess);
  successRef.current = onLoginSuccess; // a re-render of the page must not restart the camera
  const busyRef = useRef(false);
  const refusedRef = useRef(''); // a code already refused is not sent again while it stays in view
  const [busy, setBusy] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState('');

  const enter = useCallback(async text => {
    if (busyRef.current || !text || text === refusedRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const user = await signInWithQr(text);
      try {
        sessionStorage.removeItem('rsr_dev_mode_active');
      } catch { /* ignore */ }
      successRef.current(user);
    } catch (err) {
      refusedRef.current = text;
      setError(err.message);
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    let stream = null;
    let timer = null;
    let closed = false;
    canvasRef.current = document.createElement('canvas');
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        const { default: jsQR } = await import('jsqr');
        const video = videoRef.current;
        if (closed || !video) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        setCameraOn(true);
        const look = () => {
          if (closed) return;
          if (!busyRef.current && video.videoWidth) {
            enter(readFrame(jsQR, canvasRef.current, video, video.videoWidth, video.videoHeight, 720));
          }
          timer = setTimeout(look, 200);
        };
        look();
      } catch (err) {
        if (!closed) setError(CAMERA_ERRORS[err.name] || 'មិនអាចបើកកាមេរ៉ាបានទេ។ សូមជ្រើសរូប QR ខាងក្រោម។');
      }
    })();
    return () => {
      closed = true;
      clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [enter]);

  const readPicture = async file => {
    if (!file) return;
    setError('');
    refusedRef.current = '';
    const url = URL.createObjectURL(file);
    try {
      const { default: jsQR } = await import('jsqr');
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement('canvas');
      const text = [800, 1600, 400].reduce(
        (found, max) => found || readFrame(jsQR, canvas, img, img.naturalWidth, img.naturalHeight, max),
        ''
      );
      if (text) await enter(text);
      else setError('រកមិនឃើញ QR ក្នុងរូបនេះទេ។ សូមជ្រើសរូបដែលច្បាស់ជាងនេះ។');
    } catch {
      setError('មិនអាចបើករូបនេះបានទេ។');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="flex flex-col items-center text-center">
      <p className="text-xs text-slate-500 mb-4 leading-relaxed">
        សូមដាក់ QR ចូលគណនីរបស់អ្នកនៅមុខកាមេរ៉ា។ QR លើកាតសម្គាល់ខ្លួន មិនអាចប្រើចូលគណនីបានទេ។
      </p>
      <div className="relative w-64 h-64 bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center border-2 border-slate-200">
        <video ref={videoRef} muted playsInline className="absolute inset-0 w-full h-full object-cover" />
        {['top-4 left-4 border-t-2 border-l-2', 'top-4 right-4 border-t-2 border-r-2', 'bottom-4 left-4 border-b-2 border-l-2', 'bottom-4 right-4 border-b-2 border-r-2'].map(c => (
          <div key={c} className={`absolute w-6 h-6 border-blue-400 ${c}`} />
        ))}
        {(busy || (!cameraOn && !error)) && (
          <div className="absolute inset-0 bg-slate-900/70 text-white flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-xs">{busy ? 'កំពុងចូលគណនី...' : 'កំពុងបើកកាមេរ៉ា...'}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 w-full p-3 rounded-xl flex items-start gap-2 text-xs text-left leading-relaxed bg-rose-50 text-rose-800 border border-rose-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <label className={`mt-4 w-full py-2.5 bg-blue-50 hover:bg-blue-100 text-[#0B3673] border border-blue-200 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-2 ${busy ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}>
        <ImageUp className="w-4 h-4" />
        <span>ជ្រើសរូប QR ពីឧបករណ៍</span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={e => {
            readPicture(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
    </div>
  );
}

/** Sign in with a staff QR code, from the camera or from a saved picture. */
export default function QrScanModal({ isOpen, onClose, onLoginSuccess }) {
  return (
    <ModalWrapper title="ស្កេន QR ចូលគណនី" isOpen={isOpen} onClose={onClose}>
      <Scanner onLoginSuccess={onLoginSuccess} />
    </ModalWrapper>
  );
}
