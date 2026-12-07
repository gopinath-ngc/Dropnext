import React from 'react';
import { ShieldCheck, Cpu, Lock, Globe } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DropNextLogo } from '@/components/brand/DropNextLogo';

export const AboutPage: React.FC = () => {
  return (
    <AppLayout
      title="About DropNext"
      subtitle="Share Big Files. Instantly. Direct peer-to-peer large file transfer."
    >
      <div className="space-y-6">
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <DropNextLogo mode="full" variant="light" size="md" />
            <Badge tone="blue">Version 0.2.0</Badge>
          </div>
          <p className="text-sm leading-relaxed text-dn-muted">
            DropNext transfers large files directly between devices over encrypted WebRTC
            DataChannels without uploading file contents to Google Drive, Dropbox, OneDrive, or any
            cloud intermediary.
          </p>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card padding="lg" className="space-y-3">
            <div className="flex items-center gap-2 font-heading text-base font-bold text-dn-navy">
              <Cpu className="h-4 w-4 text-dn-blue" />
              <span>Technology Stack</span>
            </div>
            <ul className="space-y-1.5 text-sm text-dn-muted">
              <li>• Frontend: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion</li>
              <li>• Signaling: Node.js, Express, WebSocket (`ws`), Zod, Helmet, Rate Limiter</li>
              <li>• Transport: WebRTC `RTCDataChannel` with STUN &amp; optional TURN fallback</li>
              <li>• Streaming &amp; Integrity: File System Access API, OPFS, WASM SHA-256</li>
            </ul>
          </Card>

          <Card padding="lg" className="space-y-3">
            <div className="flex items-center gap-2 font-heading text-base font-bold text-dn-navy">
              <Lock className="h-4 w-4 text-dn-purple" />
              <span>Security &amp; Privacy Principles</span>
            </div>
            <ul className="space-y-1.5 text-sm text-dn-muted">
              <li>• CSPRNG session tokens backing every human-readable pairing code</li>
              <li>• Mandatory receiver inspection and explicit approval before transfer</li>
              <li>• DTLS encryption + Short Authentication String (SAS) peer verification</li>
              <li>• Filename &amp; path-traversal sanitization with SHA-256 verification</li>
            </ul>
          </Card>
        </div>

        <Card padding="md" className="flex flex-wrap items-center justify-between gap-3 text-xs text-dn-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-dn-navy">
            <ShieldCheck className="h-4 w-4 text-dn-success" />
            Honest Performance Disclosure
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Globe className="h-4 w-4 text-dn-blue" />
            Actual speeds depend on network bandwidth, router hardware, disk I/O, and browser limits.
          </span>
        </Card>
      </div>
    </AppLayout>
  );
};
