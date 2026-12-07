import React from 'react';
import { FileText, Trash2, X, FolderOpen } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { SelectedFileEntry } from './FileDropzone';
import { formatBytes } from '@/utils/format';
import { describeFileCategory } from '@/utils/fileUtils';

interface SelectedFileListProps {
  files: SelectedFileEntry[];
  totalBytes: number;
  onRemoveFile: (id: string) => void;
  onClearAll: () => void;
}

export const SelectedFileList: React.FC<SelectedFileListProps> = ({
  files,
  totalBytes,
  onRemoveFile,
  onClearAll,
}) => {
  if (files.length === 0) {
    return (
      <Card padding="md" className="border-dashed bg-dn-bg/40 text-center">
        <p className="text-sm font-medium text-dn-muted">
          No files selected yet. Add one or more files above to inspect their transfer payload.
        </p>
      </Card>
    );
  }

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dn-border bg-dn-bg/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-heading text-sm font-bold text-dn-navy">
            Selected Files ({files.length})
          </span>
          <Badge tone="blue">Total: {formatBytes(totalBytes)}</Badge>
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-dn-error transition-colors hover:bg-dn-error/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear all
        </button>
      </div>

      <ul className="max-h-80 divide-y divide-dn-border/70 overflow-y-auto">
        {files.map(({ metadata }) => {
          const category = describeFileCategory(metadata.mimeType, metadata.name);
          return (
            <li
              key={metadata.id}
              className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-dn-bg/40"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dn-blue/10 text-dn-blue">
                  {metadata.relativePath ? (
                    <FolderOpen className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-dn-navy" title={metadata.name}>
                    {metadata.name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-dn-muted">
                    <span>{formatBytes(metadata.size)}</span>
                    <span>•</span>
                    <span>{category}</span>
                    {metadata.relativePath && (
                      <>
                        <span>•</span>
                        <span className="truncate max-w-[220px]" title={metadata.relativePath}>
                          {metadata.relativePath}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label={`Remove ${metadata.name}`}
                onClick={() => onRemoveFile(metadata.id)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-dn-muted transition-colors hover:bg-dn-error/10 hover:text-dn-error"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
};
