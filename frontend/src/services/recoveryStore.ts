import type { TransferHistoryEntry } from '@/types';

const DB_NAME = 'dropnext_local_db';
const DB_VERSION = 1;
const RECOVERY_STORE = 'recovery_sessions';
const HISTORY_KEY = 'dropnext_transfer_history_v1';

export interface RecoveryRecord {
  key: string; // `${sessionId}:${fileId}`
  sessionId: string;
  fileId: string;
  fileName: string;
  totalSize: number;
  packetSize: number;
  confirmedOffsets: number[];
  bytesWritten: number;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECOVERY_STORE)) {
        db.createObjectStore(RECOVERY_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

export async function saveRecoveryState(record: RecoveryRecord): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(RECOVERY_STORE, 'readwrite');
    tx.objectStore(RECOVERY_STORE).put(record);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export async function loadRecoveryState(
  sessionId: string,
  fileId: string
): Promise<RecoveryRecord | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(RECOVERY_STORE, 'readonly');
    const req = tx.objectStore(RECOVERY_STORE).get(`${sessionId}:${fileId}`);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as RecoveryRecord | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      resolve(null);
    };
  });
}

export async function clearSessionRecovery(sessionId: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(RECOVERY_STORE, 'readwrite');
    const store = tx.objectStore(RECOVERY_STORE);
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (cursor) {
        const val = cursor.value as RecoveryRecord;
        if (val.sessionId === sessionId) {
          cursor.delete();
        }
        cursor.continue();
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export function loadLocalHistory(): TransferHistoryEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TransferHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendLocalHistory(entry: TransferHistoryEntry): TransferHistoryEntry[] {
  const existing = loadLocalHistory();
  const next = [entry, ...existing].slice(0, 200);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  }
  return next;
}

export function clearLocalHistory(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(HISTORY_KEY);
  }
}
