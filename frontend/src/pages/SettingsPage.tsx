import React from 'react';
import { Trash2, Server, HardDrive, Shield, Sliders } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useTransferContext } from '@/context/TransferContext';
import { useStorageEstimate } from '@/hooks/useStorageEstimate';
import { formatBytes } from '@/utils/format';
import { resolveSignalingWsUrl } from '@/services/signaling';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, clearHistory, resetSession } = useTransferContext();
  const storage = useStorageEstimate();

  return (
    <AppLayout
      title="Settings"
      subtitle="Configure transfer chunk size, security defaults, storage, and local privacy."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* General */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2 font-heading text-base font-bold text-dn-navy">
            <Sliders className="h-4 w-4 text-dn-blue" />
            <span>General &amp; Transfer Performance</span>
          </div>

          <div>
            <label htmlFor="settings-device-name" className="block text-sm font-semibold text-dn-navy">
              Default Device Name
            </label>
            <input
              id="settings-device-name"
              type="text"
              value={settings.deviceName}
              onChange={(e) => updateSettings({ deviceName: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-dn-border bg-white px-3.5 py-2 text-sm text-dn-ink focus:border-dn-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-dn-navy">
              Preferred Connection Mode
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['auto', 'local', 'internet'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateSettings({ preferredConnectionMode: mode })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize ${
                    settings.preferredConnectionMode === mode
                      ? 'border-dn-blue bg-dn-blue/10 text-dn-blue'
                      : 'border-dn-border bg-white text-dn-ink'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-dn-navy">
              Disk Read Chunk Size (1–4 MB)
            </label>
            <p className="text-xs text-dn-muted">
              Larger chunks reduce disk slice overhead on fast SSDs &amp; Gigabit LAN.
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {([1, 2, 4] as const).map((mb) => (
                <button
                  key={mb}
                  type="button"
                  onClick={() => updateSettings({ chunkSizeMb: mb })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                    settings.chunkSizeMb === mb
                      ? 'border-dn-blue bg-dn-blue/10 text-dn-blue'
                      : 'border-dn-border bg-white text-dn-ink'
                  }`}
                >
                  {mb} MB
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between pt-2 text-sm">
            <span className="font-medium text-dn-navy">Automatic Transfer Recovery</span>
            <input
              type="checkbox"
              checked={settings.autoRecovery}
              onChange={(e) => updateSettings({ autoRecovery: e.target.checked })}
              className="h-4 w-4 rounded border-dn-border text-dn-blue"
            />
          </label>
        </Card>

        {/* Security */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2 font-heading text-base font-bold text-dn-navy">
            <Shield className="h-4 w-4 text-dn-purple" />
            <span>Security Defaults</span>
          </div>

          <label className="flex items-center justify-between text-sm">
            <div>
              <span className="block font-medium text-dn-navy">Require Receiver Approval</span>
              <span className="text-xs text-dn-muted">
                Prevent automatic downloads without explicit acceptance
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.requireReceiverApproval}
              onChange={(e) => updateSettings({ requireReceiverApproval: e.target.checked })}
              className="h-4 w-4 rounded border-dn-border text-dn-blue"
            />
          </label>

          <div>
            <label className="block text-sm font-semibold text-dn-navy">
              Default Session Expiration
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {([15, 60, 360, 1440] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => updateSettings({ defaultExpiryMinutes: mins })}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold ${
                    settings.defaultExpiryMinutes === mins
                      ? 'border-dn-blue bg-dn-blue/10 text-dn-blue'
                      : 'border-dn-border bg-white text-dn-ink'
                  }`}
                >
                  {mins < 60 ? `${mins}m` : `${mins / 60}h`}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Storage */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-2 font-heading text-base font-bold text-dn-navy">
            <HardDrive className="h-4 w-4 text-dn-success" />
            <span>Local Storage &amp; Cleanup</span>
          </div>

          <div className="rounded-xl border border-dn-border bg-dn-bg/60 p-3.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-dn-muted">
              Browser Available Quota
            </p>
            <p className="mt-1 font-heading font-bold text-dn-navy">
              {storage.availableBytes !== null
                ? formatBytes(storage.availableBytes)
                : 'Unavailable in this browser'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5 text-dn-error" />}
              onClick={clearHistory}
            >
              Clear Transfer History
            </Button>
            <Button variant="outline" size="sm" onClick={resetSession}>
              Reset Active Session State
            </Button>
          </div>
        </Card>

        {/* Privacy Disclosure */}
        <Card padding="lg" className="space-y-3">
          <div className="flex items-center gap-2 font-heading text-base font-bold text-dn-navy">
            <Server className="h-4 w-4 text-dn-blue" />
            <span>Signaling Metadata Transparency</span>
          </div>
          <p className="text-xs font-mono text-dn-muted">Endpoint: {resolveSignalingWsUrl()}</p>
          <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-dn-muted">
            <li>Processes temporary session IDs, pairing codes, and expiration timestamps in RAM.</li>
            <li>Relays file names, byte sizes, and WebRTC SDP/ICE messages between peers.</li>
            <li>Never receives, stores, or inspects actual file contents.</li>
          </ul>
        </Card>
      </div>
    </AppLayout>
  );
};
