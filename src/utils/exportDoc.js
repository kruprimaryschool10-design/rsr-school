// Client-side PDF & PNG exporter with perfect Khmer Unicode font shaping
// Uses html2canvas + jspdf loaded lazily on demand to keep initial bundle small.

import { fitTablesOneLine } from './fitTables';

function sanitizeFileName(name) {
  return String(name || 'RSR_Document')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 120);
}

function resolveTarget(target) {
  if (!target) {
    return (
      document.querySelector('.print-sheet') ||
      document.querySelector('main.print-main') ||
      document.body
    );
  }
  if (typeof target === 'string') {
    const el = document.querySelector(target);
    return el || document.querySelector('.print-sheet') || document.querySelector('main.print-main');
  }
  return target;
}

function revealForExport(root) {
  // Hide non-content UI chrome & export-ignored controls inside the CLONED node only
  root.querySelectorAll('.print-hide, nav, aside, button[data-export-ignore="true"]').forEach(el => {
    el.style.display = 'none';
  });

  // Hide app-level headers/footers only when NOT inside a .print-sheet document
  root.querySelectorAll('header, footer').forEach(el => {
    if (!el.closest('.print-sheet')) {
      el.style.display = 'none';
    }
  });

  // Hide mobile-only / screen-only sections during export
  root.querySelectorAll('.print\\:hidden').forEach(el => {
    el.style.display = 'none';
  });

  // Show print-only letterheads, tables, badges & signatures inside the clone
  root.querySelectorAll('.hidden.print\\:block, .print\\:block').forEach(el => {
    el.style.display = 'block';
  });
  root.querySelectorAll('.hidden.print\\:grid, .print\\:grid').forEach(el => {
    el.style.display = 'grid';
  });
  root.querySelectorAll('.hidden.print\\:flex, .print\\:flex').forEach(el => {
    el.style.display = 'flex';
  });
  root.querySelectorAll('.hidden.print\\:inline, .print\\:inline').forEach(el => {
    el.style.display = 'inline';
  });
  root.querySelectorAll('.hidden.print\\:table-cell, .print\\:table-cell').forEach(el => {
    el.style.display = 'table-cell';
  });

  // Remove horizontal/vertical overflow clipping so wide tables capture 100% completely
  root.querySelectorAll('.overflow-x-auto, .overflow-hidden, .overflow-y-auto, .overflow-auto').forEach(el => {
    el.style.overflow = 'visible';
    el.style.maxHeight = 'none';
  });
}

function replaceFormControlsWithStyledText(liveRoot, cloneRoot) {
  const liveCtrls = liveRoot.querySelectorAll('input, textarea, select');
  const cloneCtrls = cloneRoot.querySelectorAll('input, textarea, select');

  cloneCtrls.forEach((ctrl, idx) => {
    const type = (ctrl.getAttribute('type') || '').toLowerCase();
    if (type === 'hidden' || type === 'checkbox' || type === 'radio' || type === 'file') return;
    if (ctrl.style.display === 'none' || ctrl.classList.contains('print-hide')) return;

    const live = liveCtrls[idx];
    const cs = live ? window.getComputedStyle(live) : null;

    let text = '';
    if (ctrl.tagName === 'SELECT') {
      const opt = ctrl.options?.[ctrl.selectedIndex];
      text = opt ? opt.text : ctrl.value || '';
    } else {
      text = ctrl.value || '';
    }

    const span = document.createElement('span');
    span.textContent = text;
    span.style.display = 'inline-block';
    span.style.width = '100%';
    span.style.boxSizing = 'border-box';
    span.style.whiteSpace = ctrl.tagName === 'TEXTAREA' ? 'pre-wrap' : 'normal';
    span.style.wordBreak = 'break-word';
    if (cs) {
      span.style.fontFamily = cs.fontFamily;
      span.style.fontSize = cs.fontSize;
      span.style.fontWeight = cs.fontWeight;
      span.style.lineHeight = cs.lineHeight;
      span.style.color = cs.color;
      span.style.textAlign = cs.textAlign;
      span.style.padding = cs.padding;
    } else {
      span.style.fontSize = '12px';
      span.style.color = '#0f172a';
    }
    ctrl.replaceWith(span);
  });
}

function lockImageSizes(liveRoot, cloneRoot) {
  const liveImgs = liveRoot.querySelectorAll('img');
  const cloneImgs = cloneRoot.querySelectorAll('img');
  cloneImgs.forEach((img, idx) => {
    const rawSrc = img.getAttribute('src') || '';
    if (rawSrc && !rawSrc.startsWith('data:') && !rawSrc.startsWith('blob:') && !/^https?:\/\//i.test(rawSrc)) {
      try {
        // Resolve against the page, not the domain root: on GitHub Pages the app lives under /rsr-school/
        img.setAttribute('src', new URL(rawSrc, document.baseURI).href);
      } catch {
        /* ignore */
      }
    }
    const live = liveImgs[idx];
    // Use offsetWidth/offsetHeight first because CSS transform: scale() shrinks getBoundingClientRect()
    // when a sheet is fit-to-width on mobile phones.
    const ow = live ? live.offsetWidth : 0;
    const oh = live ? live.offsetHeight : 0;
    const rect = live && (ow <= 4 || oh <= 4) ? live.getBoundingClientRect() : null;
    const w = ow > 4 ? ow : rect ? rect.width : 0;
    const h = oh > 4 ? oh : rect ? rect.height : 0;
    if (w > 4 && h > 4) {
      img.style.width = `${Math.round(w)}px`;
      img.style.height = `${Math.round(h)}px`;
      img.style.maxWidth = `${Math.round(w)}px`;
      img.style.maxHeight = `${Math.round(h)}px`;
      img.style.objectFit = window.getComputedStyle(live).objectFit || 'contain';
    } else if (/logo\.png/i.test(rawSrc)) {
      img.style.maxWidth = '84px';
      img.style.maxHeight = '84px';
      img.style.width = 'auto';
      img.style.height = 'auto';
      img.style.objectFit = 'contain';
    }
  });
}

// Build a clean, un-transformed DOM clone of a printable sheet for preview modals, PDF/PNG & Print.
export function prepareSheetClone(source, { stripPrintClass = false } = {}) {
  if (!source) return null;
  const clone = source.cloneNode(true);
  clone.style.width = '100%';
  clone.style.maxWidth = '100%';
  clone.style.margin = '0';
  clone.style.boxShadow = 'none';
  clone.style.overflow = 'visible';
  clone.style.transform = 'none';
  clone.style.transformOrigin = '';
  // Ensure root element itself is visible even if it had `hidden print:block`
  clone.style.display = 'block';

  revealForExport(clone);
  replaceFormControlsWithStyledText(source, clone);
  lockImageSizes(source, clone);

  if (stripPrintClass) {
    clone.classList.remove('print-sheet');
    clone.classList.add('rsr-a4-clone');
    clone.querySelectorAll('.print-sheet').forEach(el => {
      el.classList.remove('print-sheet');
      el.classList.add('rsr-a4-clone');
    });
  }

  return clone;
}

function measureMaxContentWidth(source, fallbackWidth) {
  let maxW = fallbackWidth;
  try {
    // offsetWidth / scrollWidth are unaffected by CSS transform: scale() on mobile fit-to-width frames
    if (source.offsetWidth > maxW) maxW = source.offsetWidth;
    if (source.scrollWidth > maxW) maxW = source.scrollWidth;
    source.querySelectorAll('table').forEach(tbl => {
      if (tbl.scrollWidth > maxW) maxW = tbl.scrollWidth;
    });
  } catch {
    /* ignore */
  }
  return Math.ceil(maxW);
}

async function renderTargetToCanvas(target, { orientation = 'portrait', paperSize = 'a4' } = {}) {
  const source = resolveTarget(target);
  if (!source) throw new Error('រកមិនឃើញឯកសារសម្រាប់ទាញយកទេ');

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
  }

  const { default: html2canvas } = await import('html2canvas');

  // Exact logical pixel width at 96 DPI:
  // A4 portrait = 794px, A4 landscape = 1123px, A5 portrait = 559px, A5 landscape = 794px
  const baseWidth = paperSize === 'a5'
    ? (orientation === 'landscape' ? 794 : 559)
    : (orientation === 'landscape' ? 1123 : 794);
  const contentWidth = measureMaxContentWidth(source, baseWidth);
  const hostPaddingX = 24;
  const hostPaddingY = 20;
  const exportWidth = contentWidth + hostPaddingX * 2;

  const sourceCS = window.getComputedStyle(source);

  const host = document.createElement('div');
  host.className = 'rsr-export-clone';
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = `${exportWidth}px`;
  host.style.background = '#ffffff';
  host.style.padding = `${hostPaddingY}px ${hostPaddingX}px`;
  host.style.zIndex = '-1';
  host.style.boxSizing = 'border-box';
  host.style.fontFamily = sourceCS.fontFamily;
  host.style.fontSize = sourceCS.fontSize;
  host.style.lineHeight = sourceCS.lineHeight;
  host.style.color = sourceCS.color;

  const clone = prepareSheetClone(source);

  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    // Allow images / fonts / layout to settle completely
    const imgs = Array.from(host.querySelectorAll('img'));
    await Promise.all(
      imgs.map(
        img =>
          new Promise(resolve => {
            if (img.complete) return resolve();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            setTimeout(resolve, 10000);
          })
      )
    );

    fitTablesOneLine(host);

    // ~290 dpi so the logo and small text stay sharp; long sheets step down to stay under the
    // canvas size limit of phones (about 16.7 million pixels).
    const area = host.offsetWidth * host.offsetHeight;
    const scale = Math.max(2, Math.min(3, Math.sqrt(16000000 / area)));

    const canvas = await html2canvas(host, {
      scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: exportWidth + 80
    });
    return canvas;
  } finally {
    host.remove();
  }
}

export async function downloadAsPNG(filename = 'RSR_Document', target = null, options = {}) {
  const canvas = await renderTargetToCanvas(target, options);
  const safeName = sanitizeFileName(filename);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${safeName}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function downloadAsPDF(filename = 'RSR_Document', target = null, options = {}) {
  const orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const paperSize = options.paperSize === 'a5' ? 'a5' : 'a4';
  const canvas = await renderTargetToCanvas(target, { orientation, paperSize });
  const { jsPDF } = await import('jspdf');
  const safeName = sanitizeFileName(filename);

  const pdf = new jsPDF({
    orientation: orientation === 'landscape' ? 'l' : 'p',
    unit: 'mm',
    format: paperSize
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 5;
  const marginY = 5;
  const usableW = pageWidth - marginX * 2;
  const usableH = pageHeight - marginY * 2;

  const imgW = usableW;
  const imgH = (canvas.height * imgW) / canvas.width;

  // Use lossless PNG so Khmer diacritics, navy/gold headers & thin borders match the PNG/screen 1:1
  const imgData = canvas.toDataURL('image/png', 1.0);

  if (imgH <= usableH) {
    pdf.addImage(imgData, 'PNG', marginX, marginY, imgW, imgH, undefined, 'FAST');
  } else {
    // Slice cleanly across multiple A4 pages without stretching
    const pxPerPage = Math.floor((usableH * canvas.width) / imgW);
    let offsetY = 0;
    let pageIdx = 0;
    while (offsetY < canvas.height) {
      const sliceH = Math.min(pxPerPage, canvas.height - offsetY);
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = sliceH;
      const ctx = sliceCanvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
      ctx.drawImage(canvas, 0, offsetY, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
      const sliceData = sliceCanvas.toDataURL('image/png', 1.0);
      const sliceMmH = (sliceH * imgW) / canvas.width;
      if (pageIdx > 0) pdf.addPage();
      pdf.addImage(sliceData, 'PNG', marginX, marginY, imgW, sliceMmH, undefined, 'FAST');
      offsetY += sliceH;
      pageIdx += 1;
    }
  }

  pdf.save(`${safeName}.pdf`);
}

// Render an element at its real size (no page margins or fit-to-width scaling), e.g. ID cards.
async function renderAtRealSize(el, scale) {
  if (document.fonts?.ready) await document.fonts.ready.catch(() => {});
  const { default: html2canvas } = await import('html2canvas');
  const width = el.offsetWidth;
  const height = el.offsetHeight;
  const host = document.createElement('div');
  host.className = 'rsr-export-clone';
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;height:${height}px;background:#ffffff;`;
  const clone = el.cloneNode(true);
  clone.style.border = '0';
  clone.querySelectorAll('.print-hide').forEach(node => node.remove());
  host.appendChild(clone);
  document.body.appendChild(host);
  // html2canvas measures the text baseline with a probe <img> added to the body. Tailwind makes images
  // `display: block`, which breaks that measurement and drops all text a few pixels.
  const baselineFix = document.createElement('style');
  baselineFix.textContent = 'body > div > img { display: inline !important; }';
  document.head.appendChild(baselineFix);
  try {
    await Promise.all(Array.from(host.querySelectorAll('img')).map(img => img.decode().catch(() => {})));
    return await html2canvas(host, {
      scale,
      width,
      height,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    });
  } finally {
    baselineFix.remove();
    host.remove();
  }
}

/** One PDF page per element; each element must already be laid out as a full A4 page. */
export async function downloadPagesAsPDF(filename, pageElements, { orientation = 'portrait' } = {}) {
  const landscape = orientation === 'landscape';
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: landscape ? 'l' : 'p', unit: 'mm', format: 'a4' });
  const pages = Array.from(pageElements);
  for (let i = 0; i < pages.length; i += 1) {
    const canvas = await renderAtRealSize(pages[i], 3);
    if (i > 0) pdf.addPage();
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, landscape ? 297 : 210, landscape ? 210 : 297);
  }
  pdf.save(`${sanitizeFileName(filename)}.pdf`);
}

export async function downloadElementAsPNG(filename, element, scale = 4) {
  const canvas = await renderAtRealSize(element, scale);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `${sanitizeFileName(filename)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// High-fidelity isolated vector Print (works cleanly on Desktop, Mobile, modals & multi-page A4!)
export async function printDocument(target = null, options = {}) {
  const orientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const paperSize = options.paperSize === 'a5' ? 'a5' : 'a4';
  const fullPage = Boolean(options.fullPage); // the sheet draws its own margins, e.g. certificates
  const pageSizeLabel = paperSize === 'a5' ? 'A5' : 'A4';
  const title = String(options.title || 'RSR Document').replace(/[<>]/g, '');
  const source = resolveTarget(target);
  if (!source) {
    window.print();
    return;
  }

  // Ensure fonts are loaded in the main document before cloning
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
  }

  const clone = prepareSheetClone(source);

  // Collect all active styles from the main document so Tailwind, Khmer fonts & custom CSS match 1:1
  const styleNodesHtml = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map(node => {
      if (node.tagName === 'LINK') {
        const href = node.getAttribute('href') || '';
        const absHref = href
          ? (() => {
              try {
                return new URL(href, document.baseURI).href;
              } catch {
                return href;
              }
            })()
          : '';
        return absHref ? `<link rel="stylesheet" href="${absHref}" />` : '';
      }
      return `<style>${node.textContent || ''}</style>`;
    })
    .join('\n');

  const sourceCS = window.getComputedStyle(source);
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = paperSize === 'a5'
    ? (orientation === 'landscape' ? '794px' : '559px')
    : (orientation === 'landscape' ? '1123px' : '794px');
  iframe.style.height = '1px';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.style.border = '0';
  iframe.style.zIndex = '-1';

  document.body.appendChild(iframe);

  const cleanup = () => {
    try {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    } catch {
      /* ignore */
    }
  };

  try {
    const win = iframe.contentWindow;
    const doc = win?.document;
    if (!win || !doc) throw new Error('Print frame unavailable');

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="km">
<head>
  <meta charset="UTF-8" />
  <base href="${window.location.origin}${import.meta.env.BASE_URL || '/'}" />
  <title>${title}</title>
  ${styleNodesHtml}
  <style>
    @page {
      size: ${pageSizeLabel} ${orientation};
      margin: ${fullPage ? '0' : paperSize === 'a5' ? '4mm' : '5mm 6mm 6mm 6mm'};
    }
    *, *::before, *::after {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
      box-sizing: border-box;
    }
    html, body {
      background: #ffffff !important;
      color: #0f172a;
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      height: auto !important;
      min-height: 0 !important;
      overflow: visible !important;
    }
    .rsr-print-root {
      width: 100%;
      background: #ffffff;
      padding: 0;
      margin: 0 auto;
    }
    .rsr-print-root .print-sheet {
      box-shadow: none !important;
      border-radius: 0 !important;
      border: none !important;
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 auto !important;
      padding: 0 !important;
      overflow: visible !important;
    }
    .rsr-print-root table {
      width: 100% !important;
      border-collapse: collapse !important;
    }
    .rsr-print-root thead {
      display: table-header-group !important;
    }
    .rsr-print-root tr {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
    }
    .rsr-print-root .print-hide,
    .rsr-print-root .print\\:hidden {
      display: none !important;
    }
    .rsr-print-root .print-sheet footer {
      display: flex !important;
    }
    .rsr-print-root .overflow-x-auto,
    .rsr-print-root .overflow-y-auto,
    .rsr-print-root .overflow-hidden,
    .rsr-print-root .overflow-auto {
      overflow: visible !important;
      max-height: none !important;
    }
    .rsr-print-root .font-moul,
    .rsr-print-root .font-m1 {
      overflow: visible !important;
    }
  </style>
</head>
<body>
  <div class="rsr-print-root" style="font-family:${sourceCS.fontFamily.replace(/"/g, "'")};font-size:${sourceCS.fontSize};line-height:${sourceCS.lineHeight};color:${sourceCS.color};"></div>
</body>
</html>`);
    doc.close();

    const mount = doc.querySelector('.rsr-print-root');
    mount.appendChild(doc.importNode(clone, true));

    // Wait for stylesheet links inside iframe (safe timeout)
    const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'));
    await Promise.all(
      links.map(
        link =>
          new Promise(resolve => {
            if (link.sheet) return resolve();
            const timer = setTimeout(resolve, 2500);
            link.addEventListener('load', () => { clearTimeout(timer); resolve(); }, { once: true });
            link.addEventListener('error', () => { clearTimeout(timer); resolve(); }, { once: true });
          })
      )
    );

    // Wait for fonts & images inside iframe
    if (doc.fonts && doc.fonts.ready) {
      try {
        await Promise.race([doc.fonts.ready, new Promise(r => setTimeout(r, 2500))]);
      } catch {
        /* ignore */
      }
    }

    const imgs = Array.from(doc.querySelectorAll('img'));
    await Promise.all(
      imgs.map(
        img =>
          new Promise(resolve => {
            if (img.complete) return resolve();
            const timer = setTimeout(resolve, 10000);
            img.addEventListener('load', () => { clearTimeout(timer); resolve(); }, { once: true });
            img.addEventListener('error', () => { clearTimeout(timer); resolve(); }, { once: true });
          })
      )
    );

    // Measure at the real printable width, then let the page rules take over again
    const paperMm = paperSize === 'a5' ? (orientation === 'landscape' ? 210 : 148) : orientation === 'landscape' ? 297 : 210;
    const widthMm = paperMm - (fullPage ? 0 : paperSize === 'a5' ? 8 : 12);
    mount.style.width = `${widthMm}mm`;
    fitTablesOneLine(mount);

    // A single sheet that is only a little longer than its page is scaled down to stay on one page
    const sheets = mount.querySelectorAll('.print-sheet');
    if (sheets.length === 1 && !fullPage) {
      const pageMm = paperSize === 'a5' ? (orientation === 'landscape' ? 148 : 210) - 8 : (orientation === 'landscape' ? 210 : 297) - 11;
      const pagePx = (pageMm * 96) / 25.4;
      sheets[0].style.setProperty('min-height', '0', 'important');
      const fit = (pagePx * 0.97) / mount.scrollHeight;
      sheets[0].style.removeProperty('min-height');
      if (fit < 1 && fit > 0.8) {
        mount.style.width = `${widthMm / fit}mm`; // scaling leaves more room across, so fit the cells again
        fitTablesOneLine(mount);
        mount.style.zoom = fit.toFixed(3);
        sheets[0].style.setProperty('min-height', '0', 'important');
      }
    }
    mount.style.width = '';

    await new Promise(r => setTimeout(r, 150));

    win.addEventListener('afterprint', () => setTimeout(cleanup, 300), { once: true });
    // Safety cleanup in case browser doesn't fire afterprint
    setTimeout(cleanup, 60000);

    win.focus();
    win.print();
  } catch (err) {
    console.warn('Iframe print fallback to window.print():', err);
    cleanup();
    window.print();
  }
}
