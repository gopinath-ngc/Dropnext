import React from 'react';
import { HardDrive, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useStorageEstimate } from '@/hooks/useStorageEstimate';
import { formatBytes } from '@/utils/format';
import { isFileSystemAccessSupported } from '@/utils/fileUtils';

export const StorageCheckCard: React.FC = () => {
  const { supported, loading, quotaBytes, usageBytes, availableBytes, error, refresh } =
    useStorageEstimate();
  const fsAccessSupported = isFileSystemAccessSupported();

  return (
    <Card padding="md" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-dn-blue/10 text-dn-blue">
            <HardDrive className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-heading text-sm font-bold text-dn-navy">
              Device Storage Readiness
            </h3>
            <p className="text-xs text-dn-muted">Live browser capability check</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          aria-label="Refresh storage estimate"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dn-border bg-white text-dn-muted hover:text-dn-navy"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-dn-border bg-dn-bg/60 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-dn-muted">
            Browser Storage Quota
          </p>
          {!supported ? (
            <p className="mt-1 text-xs font-medium text-dn-muted">
              StorageManager API unavailable in this browser.
            </p>
          ) : error ? (
            <p className="mt-1 text-xs font-medium text-dn-error">{error}</p>
          ) : loading ? (
            <p className="mt-1 text-xs text-dn-muted">Checking quota…</p>
          ) : (
            <div className="mt-1">
              <p className="font-heading text-base font-bold text-dn-navy">
                {availableBytes !== null ? formatBytes(availableBytes) : 'Unavailable'}
              </p>
              <p className="text-[11px] text-dn-muted">
                {quotaBytes !== null && usageBytes !== null
                  ? `Used ${formatBytes(usageBytes)} of ${formatBytes(quotaBytes)} browser quota`
                  : 'Browser origin quota reported'}
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-dn-border bg-dn-bg/60 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-dn-muted">
            Direct Disk Streaming
          </p>
          <div className="mt-1.5 flex items-center gap-1.5">
            {fsAccessSupported ? (
              <Badge tone="success">
                <CheckCircle2 className="h-3.5 w-3.5" />
                File System Access Ready
              </Badge>
            ) : (
              <Badge tone="warning">
                <AlertTriangle className="h-3.5 w-3.5" />
                Fallback Mode Only
              </Badge>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-dn-muted">
            {fsAccessSupported
              ? 'Allows picking a destination folder and streaming large files directly to disk.'
              : 'This browser does not expose showSaveFilePicker; large 10+ GB transfers may require Chromium or the desktop app.'}
          </p>
        </div>
      </div>
    </Card>
  );
};
