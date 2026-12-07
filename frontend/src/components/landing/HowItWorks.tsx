import React from 'react';
import { FolderPlus, Share2, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';

const STEPS = [
  {
    step: '01',
    title: 'Select Files & Create Session',
    description:
      'Drag and drop files or pick an entire folder. Choose expiry duration, optional password protection, and connection preference.',
    icon: <FolderPlus className="h-5 w-5 text-dn-blue" />,
  },
  {
    step: '02',
    title: 'Share Code, Link, or QR & Verify',
    description:
      'Send the invitation link or pairing code to the receiver. Both peers confirm device identity and the receiver approves before bytes move.',
    icon: <Share2 className="h-5 w-5 text-dn-purple" />,
  },
  {
    step: '03',
    title: 'Stream Directly & Verify SHA-256',
    description:
      'Chunks flow directly over WebRTC DataChannels straight to local storage, followed by cryptographic SHA-256 integrity verification.',
    icon: <ShieldCheck className="h-5 w-5 text-dn-success" />,
  },
];

export const HowItWorks: React.FC = () => {
  return (
    <section id="how-it-works" className="border-y border-dn-border/80 bg-white py-16 sm:py-20">
      <div className="dn-container">
        <div className="mx-auto max-w-2xl text-center">
          <span className="dn-section-eyebrow">How It Works</span>
          <h2 className="mt-4 font-display text-3xl font-extrabold text-dn-navy sm:text-4xl">
            Three clear steps from device to device
          </h2>
          <p className="mt-3 text-base text-dn-muted">
            No accounts, no cloud drive quotas, and no transfers starting without receiver consent.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {STEPS.map((item) => (
            <Card key={item.step} padding="lg" className="relative bg-dn-bg/50">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-dn-border bg-white shadow-sm">
                  {item.icon}
                </span>
                <span className="font-display text-2xl font-extrabold text-dn-navy/15">
                  {item.step}
                </span>
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-dn-navy">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-dn-muted">{item.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
