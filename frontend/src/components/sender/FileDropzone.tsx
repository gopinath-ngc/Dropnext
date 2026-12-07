import React, { useRef, useState } from 'react';
import { UploadCloud, FilePlus2, FolderUp, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { FileMetadata } from '@/types';
import { fileToMetadata, isFolderPickerSupported } from '@/utils/fileUtils';

export interface SelectedFileEntry {
  file: File;
  metadata: FileMetadata;
}

interface FileDropzoneProps {
  onAddFiles: (entries: SelectedFileEntry[]) => void;
}

async function collectFilesFromEntry(entry: FileSystemEntry): Promise<SelectedFileEntry[]> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    return new Promise((resolve) => {
      fileEntry.file(
        (file) => {
          const relPath = entry.fullPath.startsWith('/') ? entry.fullPath.slice(1) : entry.fullPath;
          resolve([{ file, metadata: fileToMetadata(file, relPath) }]);
        },
        () => resolve([])
      );
    });
  }

  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const reader = dirEntry.createReader();
    const allEntries: FileSystemEntry[] = [];

    const readBatch = (): Promise<void> =>
      new Promise((resolve) => {
        reader.readEntries(
          (batch) => {
            if (batch.length === 0) {
              resolve();
            } else {
              allEntries.push(...batch);
              void readBatch().then(resolve);
            }
          },
          () => resolve()
        );
      });

    await readBatch();
    const nested = await Promise.all(allEntries.map(collectFilesFromEntry));
    return nested.flat();
  }

  return [];
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({ onAddFiles }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dropError, setDropError] = useState<string | null>(null);
  const folderSupported = isFolderPickerSupported();

  const handleFileList = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setDropError(null);
    const entries: SelectedFileEntry[] = Array.from(fileList).map((file) => ({
      file,
      metadata: fileToMetadata(file),
    }));
    onAddFiles(entries);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    setDropError(null);

    const items = event.dataTransfer.items;
    if (items && items.length > 0) {
      const entriesToRead: FileSystemEntry[] = [];
      for (const item of Array.from(items)) {
        const entry = item.webkitGetAsEntry?.();
        if (entry) {
          entriesToRead.push(entry);
        }
      }

      if (entriesToRead.length > 0) {
        try {
          const collected = (await Promise.all(entriesToRead.map(collectFilesFromEntry))).flat();
          if (collected.length > 0) {
            onAddFiles(collected);
            return;
          }
        } catch {
          setDropError('Could not read one or more dropped folder items.');
        }
      }
    }

    handleFileList(event.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => void handleDrop(e)}
      className={`rounded-2xl border-2 border-dashed p-7 text-center transition-all sm:p-10 ${
        isDragging
          ? 'border-dn-blue bg-dn-blue/5 shadow-editorial'
          : 'border-dn-border bg-white hover:border-dn-blue/50'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFileList(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...({ webkitdirectory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        className="hidden"
        onChange={(e) => {
          handleFileList(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-dn-blue/10 to-dn-purple/10 text-dn-blue">
        <UploadCloud className="h-7 w-7" />
      </div>

      <h2 className="mt-4 font-heading text-lg font-bold text-dn-navy sm:text-xl">
        Drag and drop files or folders here
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-dn-muted">
        Files stay on your device—DropNext only reads file metadata now and streams chunks on
        demand once a peer connects.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button
          variant="primary"
          size="md"
          leftIcon={<FilePlus2 className="h-4 w-4" />}
          onClick={() => fileInputRef.current?.click()}
        >
          Browse Files
        </Button>

        <Button
          variant="outline"
          size="md"
          disabled={!folderSupported}
          leftIcon={<FolderUp className="h-4 w-4" />}
          onClick={() => folderInputRef.current?.click()}
          title={
            folderSupported
              ? 'Select an entire folder'
              : 'Folder selection is not supported by this browser'
          }
        >
          Select Folder
        </Button>
      </div>

      {!folderSupported && (
        <p className="mt-3 text-xs text-dn-muted">
          Folder selection is unavailable in this browser; multi-file selection remains active.
        </p>
      )}

      {dropError && (
        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dn-error/30 bg-dn-error/10 px-3.5 py-2 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{dropError}</span>
        </div>
      )}
    </div>
  );
};
