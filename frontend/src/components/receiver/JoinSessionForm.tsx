import React, { useState } from 'react';
import { QrCode, ClipboardPaste, ArrowRight, Camera, AlertCircle, KeyRound } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { QrScannerModal } from '@/components/ui/QrScannerModal';
import { extractSessionCodeFromInput } from '@/utils/fileUtils';

interface JoinSessionFormProps {
  code: string;
  inviteLink: string;
  receiverDeviceName: string;
  password: string;
  showPasswordField: boolean;
  joining: boolean;
  onCodeChange: (value: string) => void;
  onInviteLinkChange: (value: string) => void;
  onDeviceNameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onTogglePasswordField: (show: boolean) => void;
  onScannedUrlOrCode: (raw: string) => void;
  onSubmit: () => void;
  validationError: string | null;
  serverError: string | null;
}

export const JoinSessionForm: React.FC<JoinSessionFormProps> = ({
  code,
  inviteLink,
  receiverDeviceName,
  password,
  showPasswordField,
  joining,
  onCodeChange,
  onInviteLinkChange,
  onDeviceNameChange,
  onPasswordChange,
  onTogglePasswordField,
  onScannedUrlOrCode,
  onSubmit,
  validationError,
  serverError,
}) => {
  const [clipboardError, setClipboardError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const handlePasteLink = async () => {
    setClipboardError(null);
    if (!navigator.clipboard?.readText) {
      setClipboardError('Clipboard paste API unavailable here. Please paste manually.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setClipboardError('Clipboard is empty.');
        return;
      }
      onInviteLinkChange(text.trim());
      onScannedUrlOrCode(text.trim());
    } catch {
      setClipboardError('Clipboard permission denied. Please paste the link manually.');
    }
  };

  const activeError = validationError ?? serverError;

  return (
    <Card padding="lg" className="space-y-5">
      <div>
        <h2 className="font-heading text-lg font-bold text-dn-navy">Enter Session Credentials</h2>
        <p className="mt-1 text-sm text-dn-muted">
          Enter the pairing code shared by the sender, paste the invitation link, or scan the QR
          code.
        </p>
      </div>

      {/* Receiver Device Label */}
      <div>
        <label htmlFor="receiver-device-name" className="block text-sm font-semibold text-dn-navy">
          Your Device Label
        </label>
        <input
          id="receiver-device-name"
          type="text"
          maxLength={48}
          value={receiverDeviceName}
          onChange={(e) => onDeviceNameChange(e.target.value)}
          placeholder="e.g. Pixel / Receiver Laptop"
          className="mt-1.5 w-full rounded-xl border border-dn-border bg-white px-3.5 py-2.5 text-sm text-dn-ink focus:border-dn-blue focus:outline-none focus:ring-4 focus:ring-dn-blue/15"
        />
      </div>

      {/* Session Code */}
      <div>
        <label htmlFor="session-code-input" className="block text-sm font-semibold text-dn-navy">
          Session Code
        </label>
        <input
          id="session-code-input"
          type="text"
          value={code}
          onChange={(e) => onCodeChange(extractSessionCodeFromInput(e.target.value))}
          placeholder="e.g. DNX4-9K2P"
          maxLength={24}
          className="mt-1.5 w-full rounded-xl border border-dn-border bg-white px-4 py-3 font-mono text-base font-semibold tracking-wider text-dn-navy placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-dn-muted/70 focus:border-dn-blue focus:outline-none focus:ring-4 focus:ring-dn-blue/15"
        />
      </div>

      {/* Paste Invitation Link */}
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="invite-link-input" className="block text-sm font-semibold text-dn-navy">
            Or Paste Invitation Link
          </label>
          <button
            type="button"
            onClick={() => void handlePasteLink()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-dn-blue hover:text-dn-blue-hover"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            Paste from clipboard
          </button>
        </div>
        <input
          id="invite-link-input"
          type="url"
          value={inviteLink}
          onChange={(e) => {
            const val = e.target.value;
            onInviteLinkChange(val);
            if (val.includes('code=')) {
              onScannedUrlOrCode(val);
            }
          }}
          placeholder="http://.../receive?code=...&token=..."
          className="mt-1.5 w-full rounded-xl border border-dn-border bg-white px-3.5 py-2.5 text-sm text-dn-ink focus:border-dn-blue focus:outline-none focus:ring-4 focus:ring-dn-blue/15"
        />
        {clipboardError && <p className="mt-1.5 text-xs text-dn-error">{clipboardError}</p>}
      </div>

      {/* Optional / Required Password */}
      <div>
        {!showPasswordField ? (
          <button
            type="button"
            onClick={() => onTogglePasswordField(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-dn-purple hover:underline"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Session has a password? Enter it here
          </button>
        ) : (
          <div>
            <label htmlFor="join-password-input" className="block text-sm font-semibold text-dn-navy">
              Session Password
            </label>
            <input
              id="join-password-input"
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="Enter sender password"
              className="mt-1.5 w-full rounded-xl border border-dn-border bg-white px-3.5 py-2.5 text-sm text-dn-ink focus:border-dn-blue focus:outline-none focus:ring-4 focus:ring-dn-blue/15"
            />
          </div>
        )}
      </div>

      {/* QR Code Scanner */}
      <div className="rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-dn-border bg-white text-dn-purple">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-dn-navy">Scan Sender QR Code</p>
              <p className="text-xs text-dn-muted">
                Pair laptops and phones instantly using your camera.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Camera className="h-4 w-4" />}
            onClick={() => setScannerOpen(true)}
          >
            Open Scanner
          </Button>
        </div>
      </div>

      {activeError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-dn-error/30 bg-dn-error/10 px-4 py-3 text-sm font-medium text-red-700"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{activeError}</span>
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={joining}
        rightIcon={<ArrowRight className="h-4 w-4" />}
        onClick={onSubmit}
      >
        {joining ? 'Joining Session…' : 'Join Transfer'}
      </Button>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanned={(text) => {
          onInviteLinkChange(text);
          onScannedUrlOrCode(text);
        }}
      />
    </Card>
  );
};
