import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  FolderOpen,
  ShieldCheck,
  Home,
  Send,
  AlertCircle,
} from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useTransferContext } from '@/context/TransferContext';
import { formatBytes, formatDurationSeconds, formatSpeedBps } from '@/utils/format';

export const TransferCompletedPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    completedResults,
    completedDurationSeconds,
    completedAverageSpeedBps,
    destinationFolderName,
    resetSession,
  } = useTransferContext();

  const totalBytes = completedResults.reduce((sum, r) => sum + r.size, 0);
  const allVerified =
    completedResults.length > 0 && completedResults.every((item) => item.verified);

  return (
    <AppLayout
      title="Transfer Completed"
      subtitle="Cryptographic SHA-256 verification and delivery summary."
    >
      <div className="space-y-6">
        <Card padding="lg" className="space-y-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-dn-success/15 text-dn-success">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold text-dn-navy">
                  {completedResults.length > 0
                    ? 'Transfer Completed Successfully'
                    : 'No Completed Transfer Recorded'}
                </h2>
                <p className="text-sm text-dn-muted">
                  {session?.role === 'receiver'
                    ? 'All chunks streamed directly from sender and verified locally.'
                    : 'All files delivered directly over WebRTC DataChannel.'}
                </p>
              </div>
            </div>

            {completedResults.length > 0 && (
              <Badge tone={allVerified ? 'success' : 'error'}>
                <ShieldCheck className="h-3.5 w-3.5" />
                {allVerified ? 'SHA-256 Verified' : 'Verification Mismatch'}
              </Badge>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Total Size
              </p>
              <p className="mt-1 font-heading text-lg font-bold text-dn-navy">
                {formatBytes(totalBytes)}
              </p>
            </div>
            <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Transfer Duration
              </p>
              <p className="mt-1 font-heading text-lg font-bold text-dn-navy">
                {formatDurationSeconds(completedDurationSeconds)}
              </p>
            </div>
            <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Average Speed
              </p>
              <p className="mt-1 font-heading text-lg font-bold text-dn-blue">
                {formatSpeedBps(completedAverageSpeedBps)}
              </p>
            </div>
          </div>

          {destinationFolderName && (
            <div className="flex items-center gap-2.5 rounded-xl border border-dn-border bg-dn-bg/60 px-4 py-3 text-sm text-dn-navy">
              <FolderOpen className="h-4 w-4 text-dn-blue" />
              <span>
                Saved directly into folder: <strong>{destinationFolderName}</strong>
              </span>
            </div>
          )}

          {completedResults.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-dn-border">
              <div className="border-b border-dn-border bg-dn-bg/60 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Transferred Files &amp; SHA-256 Results
              </div>
              <ul className="divide-y divide-dn-border/70">
                {completedResults.map((item) => (
                  <li
                    key={item.fileId}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-dn-navy">{item.fileName}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-dn-muted">
                        SHA-256: {item.actualSha256}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-dn-muted">
                        {formatBytes(item.size)}
                      </span>
                      {item.verified ? (
                        <Badge tone="success">Match</Badge>
                      ) : (
                        <Badge tone="error">
                          <AlertCircle className="h-3 w-3" />
                          Mismatch
                        </Badge>
                      )}
                      {item.downloadUrl && (
                        <a
                          href={item.downloadUrl}
                          download={item.fileName}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-dn-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-dn-blue-hover"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Save File
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 border-t border-dn-border/70 pt-4">
            <Button
              variant="primary"
              leftIcon={<Send className="h-4 w-4" />}
              onClick={() => {
                resetSession();
                navigate('/send');
              }}
            >
              Transfer More Files
            </Button>
            <Link to="/" onClick={resetSession}>
              <Button variant="outline" leftIcon={<Home className="h-4 w-4" />}>
                Return Home
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
};
