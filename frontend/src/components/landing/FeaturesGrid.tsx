import React from 'react';
import {
  Zap,
  CloudOff,
  Lock,
  HardDrive,
  RefreshCw,
  Laptop,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface FeatureItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  accentClass: string;
}

const FEATURES: FeatureItem[] = [
  {
    title: 'Direct Peer-to-Peer Transfer',
    description:
      'Files stream straight from sender to receiver over WebRTC DataChannels instead of taking a slow round-trip through remote storage.',
    icon: <Zap className="h-5 w-5" />,
    accentClass: 'bg-dn-blue/10 text-dn-blue',
  },
  {
    title: 'No Cloud File Storage',
    description:
      'DropNext never uploads or stores your videos, archives, or documents on Google Drive, Dropbox, or intermediary buckets.',
    icon: <CloudOff className="h-5 w-5" />,
    accentClass: 'bg-dn-purple/10 text-dn-purple',
  },
  {
    title: 'Secure and Encrypted',
    description:
      'Protected with mandatory DTLS transport encryption, cryptographically random session tokens, optional passwords, and peer verification.',
    icon: <Lock className="h-5 w-5" />,
    accentClass: 'bg-dn-success/10 text-dn-success',
  },
  {
    title: 'Large File Support',
    description:
      'Engineered around chunked reading and streaming disk writes (1–4 MB adaptive chunks) so massive files never load entirely into RAM.',
    icon: <HardDrive className="h-5 w-5" />,
    accentClass: 'bg-dn-blue/10 text-dn-blue',
  },
  {
    title: 'Resume Interrupted Transfers',
    description:
      'Confirmed chunk tracking preserves completed progress if Wi-Fi drops, allowing re-authenticated peers to resume missing chunks.',
    icon: <RefreshCw className="h-5 w-5" />,
    accentClass: 'bg-dn-warning/15 text-amber-700',
  },
  {
    title: 'Cross-Device Sharing',
    description:
      'Responsive experience across Windows laptops, desktop browsers, tablets, mobile browsers, and an extensible desktop roadmap.',
    icon: <Laptop className="h-5 w-5" />,
    accentClass: 'bg-dn-purple/10 text-dn-purple',
  },
];

export const FeaturesGrid: React.FC = () => {
  return (
    <section className="py-16 sm:py-20">
      <div className="dn-container">
        <div className="mx-auto max-w-2xl text-center">
          <span className="dn-section-eyebrow">Built for Real Transfers</span>
          <h2 className="mt-4 font-display text-3xl font-extrabold text-dn-navy sm:text-4xl">
            Everything you need to move massive files safely
          </h2>
          <p className="mt-3 text-base text-dn-muted">
            Practical engineering focused on memory safety, privacy, and honest throughput across
            real networks.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <Card key={feature.title} hoverable padding="lg" className="flex flex-col">
              <div
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.accentClass}`}
              >
                {feature.icon}
              </div>
              <h3 className="mt-5 font-heading text-lg font-bold text-dn-navy">{feature.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-dn-muted">{feature.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
