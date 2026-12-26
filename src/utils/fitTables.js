/**
 * Keep every filled table cell on ONE line, so rows stay short and even.
 * If the table then grows wider than its paper: first the side padding gets tighter, then the widest text
 * columns shrink a little (whole column together). Only cells that are still too long at the smallest readable
 * size (e.g. a long note) wrap, so nothing is ever cut off.
 * Add `data-wrap` to a table to leave it alone.
 */
const MIN_FACTOR = 0.66;
const STEP = 0.96;

function contentWidth(cell) {
  const range = cell.ownerDocument.createRange();
  range.selectNodeContents(cell);
  return range.getBoundingClientRect().width;
}

function setFactor(col, factor) {
  col.factor = factor;
  col.parts.forEach(([el, size]) => {
    el.style.fontSize = `${(size * factor).toFixed(2)}px`;
    el.setAttribute('data-fit', '');
  });
}

function fitTable(table) {
  table.querySelectorAll('[data-fit]').forEach(el => {
    el.style.fontSize = '';
    el.style.whiteSpace = '';
    el.removeAttribute('data-fit');
  });
  table.classList.remove('rsr-tight');
  table.classList.add('rsr-one-line');

  const box = table.parentElement;
  const view = table.ownerDocument.defaultView;
  const boxStyle = view.getComputedStyle(box);
  const available = box.clientWidth - parseFloat(boxStyle.paddingLeft) - parseFloat(boxStyle.paddingRight) + 1;
  const tooWide = () => table.offsetWidth > available;
  if (!tooWide()) return;
  table.classList.add('rsr-tight');
  if (!tooWide()) return;

  const columns = new Map();
  table.querySelectorAll('tbody tr').forEach(row => {
    Array.from(row.cells).forEach(cell => {
      if (cell.colSpan > 1 || !cell.offsetWidth || !cell.textContent.trim()) return;
      const col = columns.get(cell.cellIndex) || { width: 0, factor: 1, cells: [], parts: [] };
      col.width = Math.max(col.width, contentWidth(cell));
      col.cells.push(cell);
      [cell, ...cell.querySelectorAll('*')].forEach(el => {
        if (el.style) col.parts.push([el, parseFloat(view.getComputedStyle(el).fontSize)]);
      });
      columns.set(cell.cellIndex, col);
    });
  });
  while (tooWide()) {
    const col = Array.from(columns.values())
      .filter(c => c.factor * STEP >= MIN_FACTOR)
      .sort((a, b) => b.width * b.factor - a.width * a.factor)[0];
    if (!col) break;
    setFactor(col, col.factor * STEP);
  }

  // Everything is at its smallest size: only the longest cells may wrap
  const cells = Array.from(columns.values())
    .flatMap(col => col.cells.map(cell => ({ cell, width: contentWidth(cell) })))
    .sort((a, b) => b.width - a.width);
  while (tooWide() && cells.length) {
    const limit = cells[0].width * 0.95;
    while (cells.length && cells[0].width >= limit) {
      const { cell } = cells.shift();
      cell.style.whiteSpace = 'normal';
      cell.setAttribute('data-fit', '');
    }
  }
}

export function fitTablesOneLine(root) {
  if (!root) return;
  root.querySelectorAll('table:not([data-wrap])').forEach(table => {
    if (table.offsetWidth) fitTable(table);
  });
}
