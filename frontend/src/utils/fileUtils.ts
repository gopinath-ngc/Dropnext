import type { FileMetadata } from '@/types';

export function fileToMetadata(file: File, relativePath?: string): FileMetadata {
  const rel =
    relativePath ||
    ((file as File & { webkitRelativePath?: string }).webkitRelativePath || undefined);

  return {
    id: crypto.randomUUID(),
    name: file.name,
    relativePath: rel && rel.length > 0 ? rel : undefined,
    size: file.size,
    mimeType: file.type || 'application/octet-stream',
    lastModified: file.lastModified,
  };
}

export function isFolderPickerSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const input = document.createElement('input');
  return 'webkitdirectory' in input || typeof window.showDirectoryPicker === 'function';
}

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';
}

export function describeFileCategory(mimeType: string, fileName: string): string {
  const lower = fileName.toLowerCase();
  if (mimeType.startsWith('video/') || /\.(mp4|mkv|mov|avi|webm)$/.test(lower)) return 'Video';
  if (mimeType.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|raw)$/.test(lower)) return 'Image';
  if (mimeType.startsWith('audio/') || /\.(mp3|wav|flac|aac|ogg)$/.test(lower)) return 'Audio';
  if (/\.(zip|tar|gz|7z|rar|iso|dmg)$/.test(lower)) return 'Archive / Disk';
  if (mimeType === 'application/pdf' || /\.(pdf|docx?|xlsx?|pptx?|txt|md)$/.test(lower)) return 'Document';
  return 'Binary / File';
}

export function sanitizeCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function extractSessionCodeFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed);
      const paramCode = parsed.searchParams.get('code') || parsed.searchParams.get('session');
      if (paramCode) return sanitizeCodeInput(paramCode);
    }
  } catch {
    // Fall through to plain code sanitization
  }
  return sanitizeCodeInput(trimmed);
}
