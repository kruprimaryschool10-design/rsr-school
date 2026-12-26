/**
 * RSR Personal Library File Store (IndexedDB)
 * Safely stores real PDF, Word, Excel, PowerPoint, Image & other documents
 * locally inside the browser without overflowing localStorage's 5 MB quota.
 */

import { uploadLibraryFile, downloadLibraryFile, removeLibraryFile } from '../services/cloudSession';

const DB_NAME = 'rsr_library_cache_db';
const DB_VERSION = 1;
const STORE_NAME = 'files';

export const MAX_LIBRARY_FILE_BYTES = 25 * 1024 * 1024; // 25 MB per file

function openLibraryDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser នេះមិនគាំទ្រការរក្សាទុកឯកសារក្នុងឧបករណ៍ (IndexedDB) ទេ'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('មិនអាចបើកកន្លែងរក្សាទុកឯកសារបានទេ'));
  });
}

async function saveLocalBlob(id, file) {
  const db = await openLibraryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({
      id,
      blob: file,
      fileName: file.name || 'document',
      mimeType: file.type || 'application/octet-stream',
      size: file.size || 0,
      savedAt: Date.now()
    });
    tx.oncomplete = () => {
      db.close();
      resolve(true);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('មិនអាចរក្សាទុកឯកសារបានទេ'));
    };
  });
}

async function getLocalBlob(id) {
  const db = await openLibraryDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve(req.result || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('មិនអាចអានឯកសារបានទេ'));
    };
  });
}

/** Uploads the file so every device can open it, and keeps a local copy for speed. */
export async function saveLibraryBlob(id, file, ownerId) {
  await uploadLibraryFile(ownerId, id, file);
  await saveLocalBlob(id, file).catch(() => {});
}

export async function getLibraryBlob(id, ownerId) {
  const local = await getLocalBlob(id).catch(() => null);
  if (local?.blob) return local;
  const blob = await downloadLibraryFile(ownerId, id);
  return blob ? { id, blob } : null;
}

export async function deleteLibraryBlob(id, ownerId) {
  await removeLibraryFile(ownerId, id).catch(() => {});
  try {
    const db = await openLibraryDb();
    await new Promise(resolve => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch {
    // ignore cleanup error
  }
}

export function formatFileSize(bytes = 0) {
  const n = Number(bytes || 0);
  if (!n) return '0 KB';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function classifyLibraryFile(fileName = '', mimeType = '') {
  const ext = String(fileName).split('.').pop()?.toLowerCase() || '';
  const mime = String(mimeType).toLowerCase();
  if (ext === 'pdf' || mime.includes('pdf')) return 'pdf';
  if (['doc', 'docx', 'rtf', 'odt'].includes(ext) || mime.includes('word') || mime.includes('officedocument.word')) return 'word';
  if (['xls', 'xlsx', 'csv', 'ods'].includes(ext) || mime.includes('sheet') || mime.includes('excel')) return 'excel';
  if (['ppt', 'pptx', 'odp'].includes(ext) || mime.includes('presentation') || mime.includes('powerpoint')) return 'ppt';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(ext) || mime.startsWith('image/')) return 'image';
  return 'other';
}
