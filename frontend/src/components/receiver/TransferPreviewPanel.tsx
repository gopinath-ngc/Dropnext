import React, { useState } from 'react';
import {
  ShieldCheck,
  Laptop,
  Files,
  Wifi,
  Check,
  X,
  FolderOutput,
  AlertTriangle,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { TransferSession } from '@/types';
import { formatBytes } from '@/utils/format';
import { isFileSystemAccessSupported } from '@/utils/fileUtils';

interface TransferPreviewPanelProps {
  session: TransferSession | null;
  availableStorageBytes: number | null;
  destinationFolderName: string | null;
  onPickFolder: () => Promise<string | null>;
  onAccept: () => Promise<void>;
  onReject: () => Promise<void>;
}

export const TransferPreviewPanel: React.FC<TransferPreviewPanelProps> = ({
  session,
  availableStorageBytes,
  destinationFolderName,
  onPickFolder,
  onAccept,
  onReject,
}) => {
  const [busy, setBusy] = useState(false);
  const [folderError, setFolderError] = useState<string | null>(null);
  const fsAccessSupported = isFileSystemAccessSupported();

  const hasLiveSession = Boolean(session && session.role === 'receiver');
  const insufficientStorage =
    hasLiveSession &&
    availableStorageBytes !== null &&
    session!.totalBytes > availableStorageBytes;

  const handleChooseFolder = async () => {
    setFolderError(null);
    try {
      await onPickFolder();
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setFolderError('Could not open destination folder picker.');
      }
    }
  };

  const handleAccept = async () => {
    setBusy(true);
    try {
      await onAccept();
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    setBusy(true);
    try {
      await onReject();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-dn-navy">
          Incoming Transfer Inspection
        </h2>
        <Badge tone={hasLiveSession ? 'blue' : 'neutral'}>
          {hasLiveSession ? 'Approval Required' : 'No Active Session'}
        </Badge>
      </div>

      <p className="text-sm leading-relaxed text-dn-muted">
        Files never start transferring until you verify the sender details, check storage space,
        and click <strong className="text-dn-navy">Accept Transfer</strong>.
      </p>

      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-xl border border-dn-border bg-dn-bg/50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-dn-muted">
            <Laptop className="h-4 w-4 text-dn-blue" />
            <span>Sender Device</span>
          </div>
          <span className="text-sm font-semibold text-dn-navy">
            {hasLiveSession ? session!.senderDeviceName : 'Pending connection'}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-dn-border bg-dn-bg/50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-dn-muted">
            <Wifi className="h-4 w-4 text-dn-purple" />
            <span>Connection Mode</span>
          </div>
          <span className="text-sm font-semibold capitalize text-dn-navy">
            {hasLiveSession ? session!.connectionMode : '—'}
          </span>
        </div>

        <div className="rounded-xl border border-dn-border bg-dn-bg/50 p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-dn-muted">
            <span className="inline-flex items-center gap-1.5">
              <Files className="h-3.5 w-3.5" />
              Incoming Files
            </span>
            <span>
              {hasLiveSession
                ? `${session!.files.length} files · ${formatBytes(session!.totalBytes)}`
                : '0 files · 0 B'}
            </span>
          </div>

          {hasLiveSession ? (
            <ul className="mt-3 max-h-48 divide-y divide-dn-border/60 overflow-y-auto rounded-xl border border-dn-border bg-white">
              {session!.files.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                >
                  <span className="truncate font-semibold text-dn-navy">{file.name}</span>
                  <span className="shrink-0 text-dn-muted">{formatBytes(file.size)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-dn-muted">
              File names and byte sizes appear here after joining a valid session.
            </p>
          )}
        </div>

        {/* Destination Folder Picker */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dn-border bg-dn-bg/50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-dn-muted">
            <FolderOutput className="h-4 w-4 text-dn-blue" />
            <div>
              <span className="block font-medium text-dn-navy">Destination Folder</span>
              <span className="text-xs text-dn-muted">
                {destinationFolderName
                  ? `Saving directly into: ${destinationFolderName}`
                  : fsAccessSupported
                    ? 'Optional: choose a folder for direct disk streaming'
                    : 'Browser OPFS / automatic download fallback'}
              </span>
            </div>
          </div>
          {fsAccessSupported && (
            <Button
              variant="outline"
              size="sm"
              disabled={!hasLiveSession}
              onClick={() => void handleChooseFolder()}
            >
              {destinationFolderName ? 'Change Folder' : 'Choose Folder'}
            </Button>
          )}
        </div>
        {folderError && <p className="text-xs text-dn-error">{folderError}</p>}
      </div>

      {insufficientStorage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-dn-warning/40 bg-dn-warning/10 p-3.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <strong>Storage Warning:</strong> Browser origin quota reports{' '}
            {formatBytes(availableStorageBytes!)} available, which is smaller than this{' '}
            {formatBytes(session!.totalBytes)} transfer. Choose a destination folder via File System
            Access API (if supported) to stream straight to your local disk.
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-dn-muted">
        <ShieldCheck className="h-4 w-4 text-dn-success" />
        <span>
          WebRTC DTLS encryption &amp; SAS peer verification activate once you accept.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 border-t border-dn-border/70 pt-4 sm:grid-cols-2">
        <Button
          variant="primary"
          size="md"
          disabled={!hasLiveSession || busy}
          leftIcon={<Check className="h-4 w-4" />}
          onClick={() => void handleAccept()}
        >
          Accept Transfer
        </Button>
        <Button
          variant="outline"
          size="md"
          disabled={!hasLiveSession || busy}
          leftIcon={<X className="h-4 w-4" />}
          onClick={() => void handleReject()}
        >
          Reject Transfer
        </Button>
      </div>
    </Card>
  );
};
