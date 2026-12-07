import React from 'react';
import { Shield, EyeOff, FileCheck2, Server } from 'lucide-react';
import { Card } from '@/components/ui/Card';

const PRIVACY_PILLARS = [
  {
    icon: <EyeOff className="h-5 w-5 text-dn-blue" />,
    title: 'Zero File Content on Servers',
    body: 'The signaling server only coordinates temporary session tokens, SDP descriptions, and ICE candidates. File bytes never touch the signaling server.',
  },
  {
    icon: <Shield className="h-5 w-5 text-dn-purple" />,
    title: 'Mutual Verification & Consent',
    body: 'Short pairing codes are backed by cryptographically random session tokens. Transfers wait for explicit receiver approval and peer verification.',
  },
  {
    icon: <FileCheck2 className="h-5 w-5 text-dn-success" />,
    title: 'Integrity & Local History',
    body: 'Received files are verified with SHA-256 and never auto-executed. Transfer history stays local on your device by default.',
  },
];

export const PrivacySection: React.FC = () => {
  return (
    <section id="privacy" className="border-t border-dn-border/80 bg-white py-16 sm:py-20">
      <div className="dn-container">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="dn-section-eyebrow">Privacy Architecture</span>
            <h2 className="mt-4 font-display text-3xl font-extrabold text-dn-navy sm:text-4xl">
              Your files stay between your devices
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-dn-muted sm:text-base">
              Most file-sharing tools upload your entire archive to cloud storage before your
              recipient can even start downloading. DropNext keeps coordination minimal and removes
              cloud file storage completely.
            </p>
            <div className="mt-6 rounded-2xl border border-dn-border bg-dn-bg p-4 text-xs leading-relaxed text-dn-muted">
              <div className="flex items-center gap-2 font-semibold text-dn-navy">
                <Server className="h-4 w-4 text-dn-blue" />
                What the signaling server processes
              </div>
              <p className="mt-1.5">
                Only ephemeral session IDs, expiration timestamps, peer connection status, and
                WebRTC handshake metadata (SDP/ICE) in memory until the session expires or closes.
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:col-span-7">
            {PRIVACY_PILLARS.map((item) => (
              <Card key={item.title} padding="md" className="flex items-start gap-4 bg-dn-bg/40">
                <div className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-dn-border bg-white">
                  {item.icon}
                </div>
                <div>
                  <h3 className="font-heading text-base font-bold text-dn-navy">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-dn-muted">{item.body}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
