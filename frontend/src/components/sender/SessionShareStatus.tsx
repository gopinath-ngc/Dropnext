import React, { useEffect, useState } from 'react';
import {
  Link2,
  Copy,
  Check,
  Clock,
  ShieldCheck,
  Loader2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QrCodeDisplay } from '@/components/ui/QrCodeDisplay';
import type { TransferSession } from '@/types';
import { formatBytes } from '@/utils/format';

interface SessionShareStatusProps {
  session: TransferSession | null;
  creating: boolean;
  errorMessage: string | null;
  onCancelSession: () => void;
}

function formatCountdown(expiresAtIso: string | undefined): string {
  if (!expiresAtIso) return '--:--';
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (diffMs <= 0) return 'Expired';
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const SessionShareStatus: React.FC<SessionShareStatusProps> = ({
  session,
  creating,
  errorMessage,
  onCancelSession,
}) => {
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);
  const [countdown, setCountdown] = useState('--:--');

  useEffect(() => {
    const expiresAt = session?.credentials?.expiresAt ?? session?.expiresAt;
    if (!expiresAt) return;
    setCountdown(formatCountdown(expiresAt));
    const timer = window.setInterval(() => {
      setCountdown(formatCountdown(expiresAt));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.credentials?.expiresAt, session?.expiresAt]);

  const copyText = async (value: string, field: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  if (creating) {
    return (
      <Card padding="lg" className="flex flex-col items-center justify-center py-14 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-dn-blue" />
        <h2 className="mt-4 font-heading text-lg font-bold text-dn-navy">
          Generating Secure Session…
        </h2>
        <p className="mt-1 text-sm text-dn-muted">
          Issuing CSPRNG pairing credentials and ICE configuration.
        </p>
      </Card>
    );
  }

  if (!session || !session.credentials) {
    return (
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-bold text-dn-navy">Session Invitation</h2>
          <Badge tone="neutral">Ready to Create</Badge>
        </div>

        <p className="text-sm leading-relaxed text-dn-muted">
          Select your files and click <strong className="text-dn-navy">CREATE TRANSFER</strong> to
          generate a cryptographically random pairing code, invitation link, and QR code
          instantly.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-dn-error/30 bg-dn-error/10 p-3.5 text-xs font-medium text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <div className="rounded-xl border border-dn-border bg-dn-bg/60 p-4 text-xs leading-relaxed text-dn-muted">
          <p className="font-semibold text-dn-navy">Direct WebRTC Transmission</p>
          <p className="mt-1">
            Your file bytes never pass through the signaling server. Only session credentials and
            WebRTC handshake metadata are coordinated.
          </p>
        </div>
      </Card>
    );
  }

  const creds = session.credentials;
  const receiverJoined = Boolean(session.receiverDeviceName);

  return (
    <Card padding="lg" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold text-dn-navy">Live Session Ready</h2>
        <Badge tone={receiverJoined ? 'success' : 'blue'}>
          {receiverJoined ? 'Receiver Joined' : 'Waiting for Receiver'}
        </Badge>
      </div>

      {/* Pairing Code */}
      <div className="rounded-2xl border border-dn-blue/25 bg-dn-bg/80 p-4">
        <div className="flex items-center justify-between text-xs font-semibold text-dn-muted">
          <span>PAIRING CODE</span>
          <span className="inline-flex items-center gap-1 text-dn-navy">
            <Clock className="h-3.5 w-3.5 text-dn-blue" />
            Expires in {countdown}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="font-mono text-2xl font-extrabold tracking-widest text-dn-navy sm:text-3xl">
            {creds.pairingCode}
          </span>
          <Button
            variant="outline"
            size="sm"
            leftIcon={
              copiedField === 'code' ? (
                <Check className="h-3.5 w-3.5 text-dn-success" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )
            }
            onClick={() => void copyText(creds.pairingCode, 'code')}
          >
            {copiedField === 'code' ? 'Copied' : 'Copy Code'}
          </Button>
        </div>
      </div>

      {/* Invitation Link */}
      <div className="rounded-2xl border border-dn-border bg-white p-4">
        <div className="flex items-center justify-between text-xs font-semibold text-dn-muted">
          <span className="inline-flex items-center gap-1.5">
            <Link2 className="h-3.5 w-3.5 text-dn-blue" />
            SECURE INVITATION LINK
          </span>
          <button
            type="button"
            onClick={() => void copyText(creds.invitationUrl, 'link')}
            className="inline-flex items-center gap-1 font-semibold text-dn-blue hover:text-dn-blue-hover"
          >
            {copiedField === 'link' ? (
              <>
                <Check className="h-3.5 w-3.5 text-dn-success" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </>
            )}
          </button>
        </div>
        <p className="mt-1.5 truncate rounded-lg bg-dn-bg px-2.5 py-1.5 font-mono text-xs text-dn-ink">
          {creds.invitationUrl}
        </p>
      </div>

      {/* QR Code */}
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dn-border bg-dn-bg/50 p-4 sm:flex-row">
        <QrCodeDisplay value={creds.invitationUrl} size={140} />
        <div className="space-y-2 text-center sm:text-left">
          <p className="font-heading text-sm font-bold text-dn-navy">Scan to Join Instantly</p>
          <p className="text-xs leading-relaxed text-dn-muted">
            Payload: <strong>{session.files.length}</strong>{' '}
            {session.files.length === 1 ? 'file' : 'files'} ({formatBytes(session.totalBytes)}).
            Includes cryptographically random token.
          </p>
          {session.passwordProtected && (
            <Badge tone="purple">Password Protected</Badge>
          )}
        </div>
      </div>

      {/* Live Status */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-dn-border bg-white px-4 py-3 text-xs">
        {receiverJoined ? (
          <span className="inline-flex items-center gap-2 font-semibold text-emerald-700">
            <UserCheck className="h-4 w-4 text-dn-success" />
            {session.receiverDeviceName} joined — awaiting receiver approval…
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 font-medium text-dn-muted">
            <Loader2 className="h-4 w-4 animate-spin text-dn-blue" />
            Waiting for receiver to enter code or scan QR…
          </span>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-dn-error/30 bg-dn-error/10 p-3 text-xs font-medium text-red-700"
        >
          {errorMessage}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-dn-border/70 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-dn-muted">
          <ShieldCheck className="h-4 w-4 text-dn-success" />
          Token-backed session
        </span>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<XCircle className="h-4 w-4 text-dn-error" />}
          onClick={onCancelSession}
        >
          Cancel Session
        </Button>
      </div>
    </Card>
  );
};
