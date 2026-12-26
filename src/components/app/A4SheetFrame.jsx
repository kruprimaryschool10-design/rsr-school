import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Maximize2,
  Printer,
  Download,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Loader2,
  ImageDown,
  FileText
} from 'lucide-react';
import {
  prepareSheetClone,
  printDocument,
  downloadAsPDF,
  downloadAsPNG,
  downloadPagesAsPDF,
  downloadElementAsPNG
} from '../../utils/exportDoc';
import { fitTablesOneLine } from '../../utils/fitTables';
import { toKhmerNum } from '../../data/schoolData';

/**
 * A4SheetFrame
 * - Automatically fits any A4 printable sheet edge-to-edge on mobile phones
 *   (zero horizontal left/right scrolling!) using ResizeObserver + CSS transform scale.
 * - Preserves full crisp desktop A4 layout (`794px` portrait / `1123px` landscape).
 * - Provides a sleek Dark Full-Screen A4 Viewer modal (Print, Download PDF, Close, Zoom, PNG)
 *   matching modern mobile PDF previewers.
 * - Zero impact on printing or PDF/PNG export (`exportDoc.js` resets scale & uses offsetWidth).
 */
export default function A4SheetFrame({
  children,
  title = 'ឯកសារ A4',
  subtitle = null,
  orientation = 'portrait',
  paperSize = 'a4',
  targetSelector = null,
  filename = 'RSR_Document',
  disabled = false,
  showDeskBg = true,
  showToolbar = true,
  fullPageSelector = null, // pages that already include their own margins (certificates)
  className = ''
}) {
  const isLandscape = orientation === 'landscape';
  const isA5 = paperSize === 'a5';
  const paperWidth = isA5
    ? (isLandscape ? 794 : 559)
    : (isLandscape ? 1123 : 794);
  const pageHeight = isA5
    ? (isLandscape ? 559 : 794)
    : (isLandscape ? 794 : 1123);
  const defaultSubtitle = `${isA5 ? 'A5' : 'A4'} ${isLandscape ? 'ផ្ដេក' : 'បញ្ឈរ'}`;

  const deskRef = useRef(null);
  const outerRef = useRef(null);
  const innerRef = useRef(null);

  const [scale, setScale] = useState(1);
  const [scaledHeight, setScaledHeight] = useState(null);
  const [fullscreen, setFullscreen] = useState(false);

  // Fullscreen modal state
  const viewerRef = useRef(null);
  const cloneMountRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  zoomRef.current = zoom;
  const [modalFitScale, setModalFitScale] = useState(1);
  const [cloneNaturalHeight, setCloneNaturalHeight] = useState(pageHeight);
  const [pageCount, setPageCount] = useState(1);
  const [busy, setBusy] = useState(null); // 'print' | 'pdf' | 'png' | null

  // Inline fit-to-width observer
  useLayoutEffect(() => {
    if (disabled) {
      setScale(1);
      setScaledHeight(null);
      return;
    }

    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const recalc = () => {
      // On phones, use the whole screen width: cancel the page's side padding
      const desk = deskRef.current;
      if (desk && !desk.closest('.fixed')) {
        desk.style.marginLeft = '';
        desk.style.marginRight = '';
        const screenW = document.documentElement.clientWidth;
        if (screenW < 640) {
          const rect = desk.getBoundingClientRect();
          desk.style.marginLeft = `${-Math.max(0, rect.left)}px`;
          desk.style.marginRight = `${-Math.max(0, screenW - rect.right)}px`;
        }
      }

      const availW = outer.clientWidth;
      if (!availW || availW <= 0) return;

      if (availW < paperWidth - 2) {
        const nextScale = availW / paperWidth;
        const innerH = inner.scrollHeight || inner.offsetHeight || pageHeight;
        setScale(nextScale);
        setScaledHeight(Math.ceil(innerH * nextScale));
      } else {
        setScale(1);
        setScaledHeight(null);
      }
    };

    recalc();

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(recalc);
      ro.observe(outer);
      ro.observe(inner);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(recalc).catch(() => {});
    }
    const imgs = Array.from(inner.querySelectorAll('img'));
    imgs.forEach(img => {
      if (!img.complete) img.addEventListener('load', recalc, { once: true });
    });
    const t1 = setTimeout(recalc, 180);
    window.addEventListener('resize', recalc);
    return () => {
      clearTimeout(t1);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', recalc);
    };
  }, [disabled, paperWidth, pageHeight]);

  // Filled table cells stay on one line; runs after every render because the data may have changed
  useLayoutEffect(() => {
    fitTablesOneLine(innerRef.current);
  });
  useEffect(() => {
    document.fonts?.ready?.then(() => fitTablesOneLine(innerRef.current)).catch(() => {});
  }, []);

  // Resolve real DOM sheet inside this frame (or via selector)
  const getLiveTarget = () => {
    if (targetSelector) {
      const bySel = document.querySelector(targetSelector);
      if (bySel) return bySel;
    }
    const inner = innerRef.current;
    if (!inner) return null;
    return inner.querySelector('.print-sheet') || inner.firstElementChild || inner;
  };

  // Mount clean non-interactive clone inside dark fullscreen modal
  useEffect(() => {
    if (!fullscreen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = e => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    const mount = cloneMountRef.current;
    const source = getLiveTarget();
    if (mount && source) {
      mount.innerHTML = '';
      const cloned = prepareSheetClone(source, { stripPrintClass: true });
      if (cloned) {
        // Make sure table headers/borders & padding match desktop A4 print cleanly
        cloned.style.borderRadius = '0';
        cloned.style.border = 'none';
        const phone = window.innerWidth < 640;
        cloned.style.padding = fullPageSelector ? '0' : phone ? '18px 14px' : isLandscape ? '18px 22px' : '22px 24px';
        cloned.style.background = '#ffffff';
        mount.appendChild(cloned);
        fitTablesOneLine(mount);

        const measureClone = () => {
          const h = mount.scrollHeight || mount.offsetHeight || pageHeight;
          setCloneNaturalHeight(h);
          setPageCount(Math.max(1, Math.round(h / (pageHeight * 1.06) + 0.35)));
        };

        // Measure after layout & images settle
        requestAnimationFrame(measureClone);
        const timer = setTimeout(measureClone, 250);
        return () => {
          clearTimeout(timer);
          document.body.style.overflow = prevOverflow;
          window.removeEventListener('keydown', onKeyDown);
        };
      }
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen, isLandscape, pageHeight]);

  // Keep modal fit scale responsive when rotating phone / resizing window
  useLayoutEffect(() => {
    if (!fullscreen) return;
    const viewer = viewerRef.current;
    if (!viewer) return;

    const updateModalScale = () => {
      const w = viewer.clientWidth;
      if (!w) return;
      const horizPad = w < 640 ? 0 : 36;
      const fit = Math.min(1, Math.max(0.25, (w - horizPad) / paperWidth));
      setModalFitScale(fit);

      const mount = cloneMountRef.current;
      if (mount) {
        const h = mount.scrollHeight || mount.offsetHeight || pageHeight;
        setCloneNaturalHeight(h);
      }
    };

    updateModalScale();
    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateModalScale);
      ro.observe(viewer);
      if (cloneMountRef.current) ro.observe(cloneMountRef.current);
    }
    window.addEventListener('resize', updateModalScale);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateModalScale);
    };
  }, [fullscreen, paperWidth, pageHeight]);

  // Two-finger pinch zoom inside the full-screen viewer (the page itself has browser zoom turned off)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!fullscreen || !viewer) return;
    let start = null;
    const distance = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = e => {
      if (e.touches.length === 2) start = { d: distance(e.touches), zoom: zoomRef.current };
    };
    const onMove = e => {
      if (!start || e.touches.length !== 2) return;
      e.preventDefault();
      const next = Math.min(4, Math.max(1, start.zoom * (distance(e.touches) / start.d)));
      const ratio = next / zoomRef.current;
      const box = viewer.getBoundingClientRect();
      const x = (e.touches[0].clientX + e.touches[1].clientX) / 2 - box.left;
      const y = (e.touches[0].clientY + e.touches[1].clientY) / 2 - box.top;
      const left = (viewer.scrollLeft + x) * ratio - x;
      const top = (viewer.scrollTop + y) * ratio - y;
      setZoom(next);
      requestAnimationFrame(() => viewer.scrollTo(left, top));
    };
    const onEnd = e => {
      if (e.touches.length < 2) start = null;
    };
    viewer.addEventListener('touchstart', onStart, { passive: true });
    viewer.addEventListener('touchmove', onMove, { passive: false });
    viewer.addEventListener('touchend', onEnd);
    viewer.addEventListener('touchcancel', onEnd);
    return () => {
      viewer.removeEventListener('touchstart', onStart);
      viewer.removeEventListener('touchmove', onMove);
      viewer.removeEventListener('touchend', onEnd);
      viewer.removeEventListener('touchcancel', onEnd);
    };
  }, [fullscreen]);

  const openFullscreen = () => {
    setZoom(1);
    setFullscreen(true);
  };

  const handleAction = async kind => {
    if (busy) return;
    const target = getLiveTarget();
    if (!target) return;
    setBusy(kind);
    try {
      const fullPages = fullPageSelector ? target.querySelectorAll(fullPageSelector) : [];
      if (fullPages.length && kind === 'pdf') {
        await downloadPagesAsPDF(filename, fullPages, { orientation });
      } else if (fullPages.length && kind === 'png') {
        await downloadElementAsPNG(filename, fullPages[0], 3);
      } else if (kind === 'print') {
        await printDocument(target, { orientation, paperSize, title: filename, fullPage: Boolean(fullPageSelector) });
      } else if (kind === 'pdf') {
        await downloadAsPDF(filename, target, { orientation, paperSize });
      } else if (kind === 'png') {
        await downloadAsPNG(filename, target, { orientation, paperSize });
      }
    } catch (err) {
      console.error(`A4SheetFrame ${kind} failed:`, err);
      alert(err?.message || 'មិនអាចបោះពុម្ព ឬទាញយកឯកសារបានទេ');
    } finally {
      setBusy(null);
    }
  };

  if (disabled) {
    return <div className={className}>{children}</div>;
  }

  const isScaled = scale < 0.999;
  const effectiveModalScale = modalFitScale * zoom;
  const modalScaledW = Math.ceil(paperWidth * effectiveModalScale);
  const modalScaledH = Math.ceil(cloneNaturalHeight * effectiveModalScale);
  const displaySubtitle = `${subtitle || defaultSubtitle}${pageCount > 1 ? ` · ${toKhmerNum(pageCount)} ទំព័រ` : ''}`;

  return (
    <div
      ref={deskRef}
      className={`a4-sheet-desk ${
        showDeskBg
          ? 'bg-[#e8edf5]/80 py-1.5 sm:p-4 lg:p-5 sm:rounded-3xl print:p-0 print:bg-transparent print:rounded-none'
          : ''
      } ${className}`}
    >
      {/* Compact Viewer Action Bar (Hidden in Print/Export) */}
      {showToolbar && (
        <div className="print-hide flex items-center justify-between gap-2 px-1.5 sm:px-2 pb-2 max-w-[210mm] mx-auto" style={isLandscape ? { maxWidth: '297mm' } : undefined}>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#053463]/80 min-w-0">
            <FileText className="w-3.5 h-3.5 shrink-0 text-[#053463]" />
            <span className="truncate">
              {subtitle || defaultSubtitle}
              {isScaled ? ' · សម្រួលពេញទទឹង' : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={openFullscreen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0c1729] hover:bg-[#152847] active:scale-[0.98] text-white text-[11px] font-bold shadow-xs transition shrink-0 whitespace-nowrap"
          >
            <Maximize2 className="w-3 h-3" />
            <span>មើលពេញអេក្រង់</span>
          </button>
        </div>
      )}

      {/* Auto Fit-to-Width A4 Paper Wrapper */}
      <div
        ref={outerRef}
        className="a4-sheet-outer w-full mx-auto relative overflow-hidden print:overflow-visible print:h-auto"
        style={{
          height: isScaled && scaledHeight ? `${scaledHeight}px` : 'auto',
          maxWidth: `${paperWidth}px`
        }}
      >
        <div
          ref={innerRef}
          onClick={e => {
            // On phones, tapping the paper opens it full screen (buttons and fields keep working)
            if (isScaled && showToolbar && !e.target.closest('a, button, input, select, textarea, label')) openFullscreen();
          }}
          className={`a4-sheet-inner ${isScaled ? 'a4-sheet-scaled-inner' : ''}`}
          style={
            isScaled
              ? {
                  width: `${paperWidth}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                  position: 'absolute',
                  top: 0,
                  left: 0
                }
              : {
                  width: '100%',
                  maxWidth: `${paperWidth}px`,
                  margin: '0 auto'
                }
          }
        >
          {children}
        </div>
      </div>

      {/* FULL-SCREEN DARK A4 VIEWER MODAL (Matching Mobile PDF Preview Style) */}
      {fullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="print-hide fixed inset-0 z-[1400] bg-[#0b1220] flex flex-col animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            {/* Sticky Dark Top Bar */}
            <div
              className="bg-[#0c1729] border-b border-white/10 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2.5 shrink-0 shadow-lg"
              style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}
            >
              {/* Left: Title + Format Subtitle */}
              <div className="min-w-0 flex-1 pr-1">
                <h3 className="text-white font-bold text-sm sm:text-base leading-snug truncate font-khmer-title">
                  {title}
                </h3>
                <p className="text-[11px] text-slate-400 font-medium leading-tight truncate mt-0.5">
                  {displaySubtitle}
                </p>
              </div>

              {/* Right: Print icon circle + White PDF pill + Close circle */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => handleAction('print')}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/25 bg-white/5 hover:bg-white/15 active:scale-95 disabled:opacity-60 text-white flex items-center justify-center transition"
                  title="បោះពុម្ព"
                  aria-label="បោះពុម្ព"
                >
                  {busy === 'print' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Printer className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => handleAction('pdf')}
                  className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-full bg-white hover:bg-slate-100 active:scale-95 disabled:opacity-70 text-[#0b1526] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-sm transition whitespace-nowrap"
                  title="ទាញយក PDF"
                >
                  {busy === 'pdf' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>ទាញយក PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white flex items-center justify-center transition"
                  title="បិទ"
                  aria-label="បិទ"
                >
                  <X className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                </button>
              </div>
            </div>

            {/* Scrollable Dark Paper Viewport */}
            <div
              ref={viewerRef}
              className={`flex-1 overflow-y-auto overscroll-contain bg-[#0b1220] sm:px-4 sm:pt-2.5 pb-24 ${
                zoom <= 1 ? 'overflow-x-hidden' : 'overflow-x-auto'
              }`}
            >
              <div
                className="mx-auto relative"
                style={{
                  width: `${modalScaledW}px`,
                  height: `${modalScaledH}px`
                }}
              >
                <div
                  className="bg-white shadow-[0_14px_40px_rgba(0,0,0,0.52)] overflow-hidden"
                  style={{
                    width: `${paperWidth}px`,
                    transform: `scale(${effectiveModalScale})`,
                    transformOrigin: 'top left',
                    position: 'absolute',
                    top: 0,
                    left: 0
                  }}
                >
                  <div ref={cloneMountRef} className="rsr-a4-clone-root a4-sheet-scaled-inner bg-white" />
                </div>
              </div>
            </div>

            {/* Floating Bottom Zoom & PNG Pill */}
            <div
              className="fixed left-1/2 -translate-x-1/2 bottom-4 z-[1410] bg-[#0c1729]/95 backdrop-blur-md border border-white/15 rounded-full px-2 py-1.5 flex items-center gap-1 shadow-[0_10px_30px_rgba(0,0,0,0.55)]"
              style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              <button
                type="button"
                onClick={() => setZoom(z => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                className="w-8 h-8 rounded-full hover:bg-white/10 text-white flex items-center justify-center transition"
                title="បង្រួម"
                aria-label="បង្រួម"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="px-2.5 h-8 rounded-full hover:bg-white/10 text-white text-xs font-bold font-sans inline-flex items-center gap-1 transition"
                title="សម្រួលពេញទទឹង"
              >
                {zoom !== 1 && <RotateCcw className="w-3 h-3 text-amber-300" />}
                <span>{zoom === 1 ? 'ពេញទទឹង' : `${Math.round(zoom * 100)}%`}</span>
              </button>
              <button
                type="button"
                onClick={() => setZoom(z => Math.min(4, +(z + 0.25).toFixed(2)))}
                className="w-8 h-8 rounded-full hover:bg-white/10 text-white flex items-center justify-center transition"
                title="ពង្រីក"
                aria-label="ពង្រីក"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="w-[1px] h-5 bg-white/15 mx-0.5" />
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => handleAction('png')}
                className="px-2.5 h-8 rounded-full bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold inline-flex items-center gap-1 transition disabled:opacity-60"
                title="ទាញយករូបភាព PNG"
              >
                {busy === 'png' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImageDown className="w-3.5 h-3.5" />
                )}
                <span>PNG</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
