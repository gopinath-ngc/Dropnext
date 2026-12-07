import React, { useState } from 'react';
import { Clock, KeyRound, ShieldCheck, Wifi, Globe, Sparkles, Eye, EyeOff, Send } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import type { ConnectionMode, SessionExpiryMinutes } from '@/types';

export interface SessionConfigState {
  senderDeviceName: string;
  expiryMinutes: SessionExpiryMinutes;
  passwordEnabled: boolean;
  password: string;
  requireReceiverApproval: boolean;
  connectionMode: ConnectionMode;
}

interface SessionConfigPanelProps {
  config: SessionConfigState;
  onChange: (next: SessionConfigState) => void;
  onSubmit: () => void;
  hasFiles: boolean;
  validationError: string | null;
}

const EXPIRY_OPTIONS: { value: SessionExpiryMinutes; label: string }[] = [
  { value: 15, label: '15 minutes' },
  { value: 60, label: '1 hour' },
  { value: 360, label: '6 hours' },
  { value: 1440, label: '24 hours' },
];

const CONNECTION_OPTIONS: {
  value: ConnectionMode;
  label: string;
  hint: string;
  icon: React.ReactNode;
}[] = [
  {
    value: 'auto',
    label: 'Automatic',
    hint: 'Prefer direct LAN first, then Internet P2P',
    icon: <Sparkles className="h-4 w-4 text-dn-blue" />,
  },
  {
    value: 'local',
    label: 'Local Network',
    hint: 'Same Wi-Fi or Ethernet LAN',
    icon: <Wifi className="h-4 w-4 text-dn-success" />,
  },
  {
    value: 'internet',
    label: 'Internet P2P',
    hint: 'Remote devices via STUN / optional TURN',
    icon: <Globe className="h-4 w-4 text-dn-purple" />,
  },
];

export const SessionConfigPanel: React.FC<SessionConfigPanelProps> = ({
  config,
  onChange,
  onSubmit,
  hasFiles,
  validationError,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Card padding="lg" className="space-y-6">
      <div>
        <h2 className="font-heading text-lg font-bold text-dn-navy">Session Configuration</h2>
        <p className="mt-1 text-sm text-dn-muted">
          Control expiration, access protection, and how peers connect.
        </p>
      </div>

      {/* Sender Device Name */}
      <div>
        <label htmlFor="sender-device-name" className="block text-sm font-semibold text-dn-navy">
          Your Device Label
        </label>
        <input
          id="sender-device-name"
          type="text"
          maxLength={48}
          value={config.senderDeviceName}
          onChange={(e) => onChange({ ...config, senderDeviceName: e.target.value })}
          placeholder="e.g. Studio Windows Laptop"
          className="mt-1.5 w-full rounded-xl border border-dn-border bg-white px-3.5 py-2.5 text-sm text-dn-ink focus:border-dn-blue focus:outline-none focus:ring-4 focus:ring-dn-blue/15"
        />
      </div>

      {/* Expiry Options */}
      <div>
        <div className="flex items-center gap-1.5 text-sm font-semibold text-dn-navy">
          <Clock className="h-4 w-4 text-dn-blue" />
          <span>Session Expiration</span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {EXPIRY_OPTIONS.map((option) => {
            const active = config.expiryMinutes === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ ...config, expiryMinutes: option.value })}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                  active
                    ? 'border-dn-blue bg-dn-blue/10 text-dn-blue shadow-sm'
                    : 'border-dn-border bg-white text-dn-ink hover:bg-dn-bg'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Connection Mode */}
      <div>
        <span className="block text-sm font-semibold text-dn-navy">Connection Mode</span>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
          {CONNECTION_OPTIONS.map((opt) => {
            const active = config.connectionMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...config, connectionMode: opt.value })}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-dn-blue bg-dn-blue/5 ring-2 ring-dn-blue/20'
                    : 'border-dn-border bg-white hover:bg-dn-bg/70'
                }`}
              >
                <div className="flex items-center gap-2 font-heading text-sm font-bold text-dn-navy">
                  {opt.icon}
                  <span>{opt.label}</span>
                </div>
                <p className="mt-1 text-xs leading-snug text-dn-muted">{opt.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Security Toggles */}
      <div className="space-y-4 rounded-2xl border border-dn-border bg-dn-bg/60 p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-dn-success" />
            <div>
              <div className="flex items-center gap-1.5 text-sm font-semibold text-dn-navy">
                <span>Require Receiver Approval</span>
                <Tooltip content="Transmission will never begin until the receiver inspects the file list and clicks Accept Transfer." />
              </div>
              <p className="text-xs text-dn-muted">
                Recommended. Prevents unwanted incoming file pushes.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            aria-label="Require receiver approval"
            checked={config.requireReceiverApproval}
            onChange={(e) => onChange({ ...config, requireReceiverApproval: e.target.checked })}
            className="mt-1 h-4 w-4 rounded border-dn-border text-dn-blue focus:ring-dn-blue"
          />
        </div>

        <div className="border-t border-dn-border/70 pt-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-dn-purple" />
              <div>
                <span className="text-sm font-semibold text-dn-navy">Optional Password</span>
                <p className="text-xs text-dn-muted">
                  Add a shared passphrase on top of the session token.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              aria-label="Enable optional session password"
              checked={config.passwordEnabled}
              onChange={(e) =>
                onChange({
                  ...config,
                  passwordEnabled: e.target.checked,
                  password: e.target.checked ? config.password : '',
                })
              }
              className="mt-1 h-4 w-4 rounded border-dn-border text-dn-blue focus:ring-dn-blue"
            />
          </div>

          {config.passwordEnabled && (
            <div className="relative mt-3">
              <input
                type={showPassword ? 'text' : 'password'}
                value={config.password}
                onChange={(e) => onChange({ ...config, password: e.target.value })}
                placeholder="Enter session password (min 4 characters)"
                className="w-full rounded-xl border border-dn-border bg-white py-2.5 pl-3.5 pr-10 text-sm text-dn-ink focus:border-dn-blue focus:outline-none focus:ring-4 focus:ring-dn-blue/15"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-dn-muted hover:text-dn-navy"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="rounded-xl border border-dn-error/30 bg-dn-error/10 px-4 py-3 text-sm font-medium text-red-700"
        >
          {validationError}
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={!hasFiles}
        leftIcon={<Send className="h-4 w-4" />}
        onClick={onSubmit}
      >
        CREATE TRANSFER
      </Button>
    </Card>
  );
};
