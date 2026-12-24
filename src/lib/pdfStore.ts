export interface ChapterPdfMeta {
  id: string;
  chapterId: string;
  name: string;
  size: number;
  addedAt: number;
}

interface StoredPdfRecord extends ChapterPdfMeta {
  blob: Blob;
}

const DB_NAME = 'jee_2027_tracker_pdfs';
const DB_VERSION = 1;
const STORE_NAME = 'pdfs';
export const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB per file

let dbPromise: Promise<IDBDatabase> | null = null;

function openPdfDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_chapter', 'chapterId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Could not open PDF storage.'));
    };
  });
  return dbPromise;
}

function makePdfId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isPdfFile(file: File): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  );
}

export async function listChapterPdfs(chapterId: string): Promise<ChapterPdfMeta[]> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const index = tx.objectStore(STORE_NAME).index('by_chapter');
    const req = index.getAll(chapterId);

    req.onsuccess = () => {
      const records = (req.result as StoredPdfRecord[]) ?? [];
      const metas: ChapterPdfMeta[] = records
        .map(({ id, chapterId: chId, name, size, addedAt }) => ({
          id,
          chapterId: chId,
          name,
          size,
          addedAt,
        }))
        .sort((a, b) => b.addedAt - a.addedAt);
      resolve(metas);
    };
    req.onerror = () => reject(req.error ?? new Error('Could not list PDFs.'));
  });
}

export async function listAllPdfCounts(): Promise<Record<string, number>> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const counts: Record<string, number> = {};
    const cursorReq = store.index('by_chapter').openKeyCursor();

    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result;
      if (!cursor) {
        resolve(counts);
        return;
      }
      const chId = String(cursor.key);
      counts[chId] = (counts[chId] ?? 0) + 1;
      cursor.continue();
    };
    cursorReq.onerror = () => reject(cursorReq.error ?? new Error('Could not count PDFs.'));
  });
}

export async function saveChapterPdfs(
  chapterId: string,
  files: File[],
): Promise<ChapterPdfMeta[]> {
  const validFiles = files.filter(isPdfFile);
  if (validFiles.length === 0) {
    throw new Error('Please choose one or more PDF files.');
  }

  for (const file of validFiles) {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error(`"${file.name}" exceeds the 50 MB limit.`);
    }
  }

  const db = await openPdfDb();
  const saved: ChapterPdfMeta[] = [];

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    validFiles.forEach((file, idx) => {
      const record: StoredPdfRecord = {
        id: makePdfId(),
        chapterId,
        name: file.name,
        size: file.size,
        addedAt: Date.now() + idx,
        blob: file.type === 'application/pdf' ? file : new Blob([file], { type: 'application/pdf' }),
      };
      store.put(record);
      saved.push({
        id: record.id,
        chapterId: record.chapterId,
        name: record.name,
        size: record.size,
        addedAt: record.addedAt,
      });
    });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save PDF files.'));
  });

  return saved;
}

export async function getPdfRecord(pdfId: string): Promise<StoredPdfRecord | null> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(pdfId);
    req.onsuccess = () => resolve((req.result as StoredPdfRecord | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Could not load PDF file.'));
  });
}

export async function deleteChapterPdf(pdfId: string): Promise<void> {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(pdfId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not delete PDF file.'));
  });
}
