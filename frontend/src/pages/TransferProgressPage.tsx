import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Pause,
  Play,
  XCircle,
  ShieldCheck,
  Wifi,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  FileText,
} from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useTransferContext } from '@/context/TransferContext';
import { formatBytes, formatRemainingTime, formatSpeedBps } from '@/utils/format';
import type { ConnectionTransportType, TransferStatus } from '@/types';

function statusBadgeTone(status: TransferStatus): 'blue' | 'success' | 'warning' | 'error' | 'neutral' {
  if (status === 'completed') return 'success';
  if (status === 'transferring' || status === 'verifying' || status === 'connecting') return 'blue';
  if (status === 'paused' || status === 'recovering') return 'warning';
  if (status === 'failed' || status === 'cancelled' || status === 'rejected' || status === 'expired') {
    return 'error';
  }
  return 'neutral';
}

function formatTransportLabel(type: ConnectionTransportType): string {
  switch (type) {
    case 'direct-lan':
      return 'Direct Local Network (LAN)';
    case 'direct-stun':
      return 'Direct Internet P2P (STUN)';
    case 'relayed-turn':
      return 'Relayed via TURN Server';
    default:
      return 'Negotiating ICE Path…';
  }
}

export const TransferProgressPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    session,
    peerConnection,
    progress,
    sasConfirmedByLocal,
    sasConfirmedByRemote,
    errorMessage,
    confirmSasMatch,
    pauseTransfer,
    resumeTransfer,
    cancelTransfer,
    resetSession,
  } = useTransferContext();

  useEffect(() => {
    if (session?.status === 'completed') {
      navigate('/completed');
    }
  }, [navigate, session?.status]);

  if (!session) {
    return (
      <AppLayout
        title="Transfer Dashboard"
        subtitle="Real-time WebRTC peer-to-peer stream telemetry."
      >
        <Card padding="lg" className="text-center">
          <Activity className="mx-auto h-10 w-10 text-dn-blue/70" />
          <h2 className="mt-4 font-heading text-lg font-bold text-dn-navy">
            No Active Transfer Session
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-dn-muted">
            Start a new transfer as a sender or join an existing session with a pairing code.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/send">
              <Button variant="primary">Create a Transfer</Button>
            </Link>
            <Link to="/receive">
              <Button variant="outline">Join a Transfer</Button>
            </Link>
          </div>
        </Card>
      </AppLayout>
    );
  }

  const totalBytes = progress?.totalBytes ?? session.totalBytes;
  const bytesTransferred = progress?.bytesTransferred ?? 0;
  const percentage = Math.min(100, Math.max(0, progress?.percentage ?? 0));
  const currentSpeedBps = progress?.currentSpeedBps ?? 0;
  const averageSpeedBps = progress?.averageSpeedBps ?? 0;
  const eta = progress?.estimatedRemainingSeconds ?? null;
  const completedFilesCount = progress?.completedFilesCount ?? 0;
  const totalFilesCount = progress?.totalFilesCount ?? session.files.length;
  const currentFile = progress?.files.find((f) => f.fileId === progress.currentFileId);
  const status = progress?.status ?? session.status;
  const isPaused = status === 'paused';
  const isTerminal =
    status === 'failed' || status === 'cancelled' || status === 'rejected' || status === 'expired';

  return (
    <AppLayout
      title="Transfer Progress"
      subtitle={`Direct ${session.role === 'sender' ? 'upload stream to' : 'download stream from'} ${
        session.role === 'sender'
          ? session.receiverDeviceName ?? 'Receiver'
          : session.senderDeviceName
      }`}
    >
      <div className="space-y-6">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-dn-error/30 bg-dn-error/10 p-4 text-sm font-medium text-red-800"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>{errorMessage}</div>
          </div>
        )}

        {/* Main Progress Card */}
        <Card padding="lg" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Badge tone={statusBadgeTone(status)} className="capitalize">
                {status === 'connecting' || status === 'verifying' || status === 'recovering' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                {status.replace(/_/g, ' ')}
              </Badge>
              <span className="text-sm font-medium text-dn-muted">
                {completedFilesCount} of {totalFilesCount} files completed
              </span>
            </div>

            <div className="font-display text-2xl font-extrabold text-dn-navy">
              {percentage.toFixed(1)}%
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-4 w-full overflow-hidden rounded-full bg-dn-surface-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-dn-blue to-dn-purple transition-all duration-150"
              style={{ width: `${percentage}%` }}
            />
          </div>

          {/* Live Metrics Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Transferred
              </p>
              <p className="mt-1 font-heading text-lg font-bold text-dn-navy">
                {formatBytes(bytesTransferred)}
              </p>
              <p className="text-xs text-dn-muted">of {formatBytes(totalBytes)}</p>
            </div>

            <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Current Speed
              </p>
              <p className="mt-1 font-heading text-lg font-bold text-dn-blue">
                {formatSpeedBps(currentSpeedBps)}
              </p>
              <p className="text-xs text-dn-muted">Avg: {formatSpeedBps(averageSpeedBps)}</p>
            </div>

            <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Time Remaining
              </p>
              <p className="mt-1 font-heading text-lg font-bold text-dn-navy">
                {formatRemainingTime(eta)}
              </p>
              <p className="text-xs text-dn-muted">
                Current: {currentFile?.fileName ?? session.files[0]?.name ?? '—'}
              </p>
            </div>

            <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
                Connection
              </p>
              <p className="mt-1 font-heading text-sm font-bold text-dn-navy">
                {formatTransportLabel(peerConnection?.transportType ?? 'unknown')}
              </p>
              <p className="mt-0.5 text-xs capitalize text-dn-muted">
                Quality: {peerConnection?.quality ?? 'checking'}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dn-border/70 pt-4">
            <div className="flex flex-wrap gap-3">
              {!isTerminal && (
                <>
                  {isPaused ? (
                    <Button
                      variant="primary"
                      size="md"
                      leftIcon={<Play className="h-4 w-4" />}
                      onClick={resumeTransfer}
                    >
                      Resume
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="md"
                      disabled={status !== 'transferring'}
                      leftIcon={<Pause className="h-4 w-4" />}
                      onClick={pauseTransfer}
                    >
                      Pause
                    </Button>
                  )}

                  <Button
                    variant="danger"
                    size="md"
                    leftIcon={<XCircle className="h-4 w-4" />}
                    onClick={() => void cancelTransfer()}
                  >
                    Cancel Transfer
                  </Button>
                </>
              )}

              {isTerminal && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => {
                    resetSession();
                    navigate(session.role === 'sender' ? '/send' : '/receive');
                  }}
                >
                  Start New Transfer
                </Button>
              )}
            </div>

            {peerConnection?.transportType === 'relayed-turn' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                <Wifi className="h-4 w-4" />
                Relayed via TURN (direct firewall traversal blocked)
              </span>
            )}
          </div>
        </Card>

        {/* Peer SAS Verification & Individual File Progress */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card padding="lg" className="space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-dn-navy">
                Peer Identity Verification (SAS)
              </h2>
              <ShieldCheck className="h-5 w-5 text-dn-success" />
            </div>

            <p className="text-xs leading-relaxed text-dn-muted">
              Confirm this 6-digit code matches on both devices to verify DTLS peer fingerprints
              without relying solely on the signaling server.
            </p>

            <div className="rounded-2xl border border-dn-border bg-dn-bg p-4 text-center">
              <span className="font-mono text-2xl font-extrabold tracking-widest text-dn-navy">
                {peerConnection?.sasVerificationCode ?? '--- ---'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-dn-muted">
                Remote peer: {sasConfirmedByRemote ? 'Confirmed' : 'Pending'}
              </span>
              {sasConfirmedByLocal ? (
                <Badge tone="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirmed by you
                </Badge>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!peerConnection?.sasVerificationCode}
                  onClick={() => void confirmSasMatch()}
                >
                  Confirm Code Matches
                </Button>
              )}
            </div>
          </Card>

          <Card padding="lg" className="space-y-4 lg:col-span-7">
            <h2 className="font-heading text-base font-bold text-dn-navy">
              Individual File Progress
            </h2>
            <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {(progress?.files ??
                session.files.map((f) => ({
                  fileId: f.id,
                  fileName: f.name,
                  bytesTransferred: 0,
                  totalBytes: f.size,
                  percentage: 0,
                  status: session.status,
                }))).map((item) => (
                <li
                  key={item.fileId}
                  className="rounded-xl border border-dn-border bg-dn-bg/40 p-3.5"
                >
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-dn-navy">
                      <FileText className="h-4 w-4 shrink-0 text-dn-blue" />
                      <span className="truncate">{item.fileName}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-dn-muted">
                      {formatBytes(item.bytesTransferred)} / {formatBytes(item.totalBytes)}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-dn-surface-muted">
                    <div
                      className="h-full rounded-full bg-dn-blue transition-all duration-150"
                      style={{ width: `${Math.min(100, item.percentage)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
};
