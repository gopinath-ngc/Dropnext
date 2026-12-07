import { sanitizeFileName, sanitizeRelativePath } from '@shared/validation/session';
import { StreamingSha256 } from './verification';

export type WriterBackendType = 'fs-access' | 'opfs' | 'memory-blob';

export interface ActiveFileWriteSession {
  fileId: string;
  fileName: string;
  backend: WriterBackendType;
  writeChunk: (offset: number, data: Uint8Array) => Promise<void>;
  finalize: () => Promise<{ sha256Hex: string; downloadUrl?: string; savedToFolder: boolean }>;
  abort: () => Promise<void>;
}

async function resolveDirectorySubpath(
  rootDir: FileSystemDirectoryHandle,
  relativePath: string | undefined,
  safeFileName: string
): Promise<{ dir: FileSystemDirectoryHandle; fileName: string }> {
  const cleanRel = sanitizeRelativePath(relativePath);
  if (!cleanRel) {
    return { dir: rootDir, fileName: safeFileName };
  }
  const parts = cleanRel.split('/');
  const leafName = sanitizeFileName(parts.pop() ?? safeFileName);
  let current = rootDir;
  for (const folder of parts) {
    current = await current.getDirectoryHandle(folder, { create: true });
  }
  return { dir: current, fileName: leafName };
}

export class ReceiverFileWriterFactory {
  private selectedDirHandle: FileSystemDirectoryHandle | null = null;

  get hasDirectorySelected(): boolean {
    return this.selectedDirHandle !== null;
  }

  get selectedDirectoryName(): string | null {
    return this.selectedDirHandle?.name ?? null;
  }

  async promptDestinationFolder(): Promise<string | null> {
    if (typeof window.showDirectoryPicker !== 'function') {
      return null;
    }
    const handle = await window.showDirectoryPicker();
    this.selectedDirHandle = handle;
    return handle.name;
  }

  async openFileWriter(params: {
    fileId: string;
    fileName: string;
    relativePath?: string;
    totalSize: number;
    resumeOffset?: number;
  }): Promise<ActiveFileWriteSession> {
    const safeName = sanitizeFileName(params.fileName);
    const hasher = new StreamingSha256();
    await hasher.init();

    // Tier 1: File System Access API (direct-to-disk streaming)
    if (this.selectedDirHandle) {
      const { dir, fileName } = await resolveDirectorySubpath(
        this.selectedDirHandle,
        params.relativePath,
        safeName
      );
      const fileHandle = await dir.getFileHandle(fileName, { create: true });
      const keepExisting = (params.resumeOffset ?? 0) > 0;
      const writable = await fileHandle.createWritable({ keepExistingData: keepExisting });

      return {
        fileId: params.fileId,
        fileName,
        backend: 'fs-access',
        writeChunk: async (offset, data) => {
          await writable.write({ type: 'write', position: offset, data: data as BufferSource });
          hasher.update(data);
        },
        finalize: async () => {
          await writable.close();
          return {
            sha256Hex: hasher.digestHex(),
            savedToFolder: true,
          };
        },
        abort: async () => {
          await writable.abort();
        },
      };
    }

    // Tier 2: Origin Private File System (OPFS) streaming fallback
    if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
      try {
        const opfsRoot = await navigator.storage.getDirectory();
        const opfsName = `${params.fileId}-${safeName}`;
        const opfsHandle = await opfsRoot.getFileHandle(opfsName, { create: true });
        const keepExisting = (params.resumeOffset ?? 0) > 0;
        const writable = await opfsHandle.createWritable({ keepExistingData: keepExisting });

        return {
          fileId: params.fileId,
          fileName: safeName,
          backend: 'opfs',
          writeChunk: async (offset, data) => {
            await writable.write({ type: 'write', position: offset, data: data as BufferSource });
            hasher.update(data);
          },
          finalize: async () => {
            await writable.close();
            const file = await opfsHandle.getFile();
            const downloadUrl = URL.createObjectURL(file);
            return {
              sha256Hex: hasher.digestHex(),
              downloadUrl,
              savedToFolder: false,
            };
          },
          abort: async () => {
            await writable.abort();
            await opfsRoot.removeEntry(opfsName).catch(() => undefined);
          },
        };
      } catch {
        // Fall through to memory Blob fallback if OPFS fails
      }
    }

    // Tier 3: In-memory Blob parts fallback (safe only for smaller files)
    const parts: BlobPart[] = [];
    return {
      fileId: params.fileId,
      fileName: safeName,
      backend: 'memory-blob',
      writeChunk: async (_offset, data) => {
        const copy = new Uint8Array(data.byteLength);
        copy.set(data);
        parts.push(copy.buffer);
        hasher.update(copy);
      },
      finalize: async () => {
        const blob = new Blob(parts);
        parts.length = 0;
        const downloadUrl = URL.createObjectURL(blob);
        return {
          sha256Hex: hasher.digestHex(),
          downloadUrl,
          savedToFolder: false,
        };
      },
      abort: async () => {
        parts.length = 0;
      },
    };
  }
}
