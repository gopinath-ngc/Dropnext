import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Download, ShieldCheck, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PeerSharingIllustration } from '@/components/brand/PeerSharingIllustration';

const WORKFLOW_STEPS = [
  'Select File',
  'Create Session',
  'Share Code',
  'Connect',
  'Accept',
  'Transfer',
  'Verify',
  'Complete',
];

export const HeroSection: React.FC = () => {
  return (
    <section className="relative overflow-hidden pb-16 pt-10 sm:pb-24 sm:pt-16">
      {/* Subtle editorial background wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[540px] bg-gradient-to-b from-white via-dn-bg to-dn-bg"
      />

      <div className="dn-container">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-6"
          >
            <Badge tone="blue" className="mb-5">
              <ShieldCheck className="h-3.5 w-3.5" />
              Direct Peer-to-Peer · Zero Cloud Storage
            </Badge>

            <h1 className="font-display text-4xl font-extrabold leading-[1.1] text-dn-navy sm:text-5xl lg:text-[3.4rem]">
              Share Big Files.{' '}
              <span className="bg-gradient-to-r from-dn-blue to-dn-purple bg-clip-text text-transparent">
                Instantly.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-lg leading-relaxed text-dn-muted sm:text-xl">
              Transfer large files directly between devices. No cloud uploads. No unnecessary
              waiting.
            </p>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <Link to="/send">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  Create a Transfer
                </Button>
              </Link>
              <Link to="/receive">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  leftIcon={<Download className="h-4 w-4" />}
                >
                  Join a Transfer
                </Button>
              </Link>
            </div>

            <p className="mt-5 text-xs leading-relaxed text-dn-muted">
              Designed for large transfers (8 GB to 100 GB+ depending on browser, disk, and
              network conditions) without uploading files to third-party drives.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: 'easeOut' }}
            className="lg:col-span-6"
          >
            <PeerSharingIllustration />
          </motion.div>
        </div>

        {/* Clean editorial end-to-end flow strip */}
        <div className="mt-14 rounded-2xl border border-dn-border bg-white px-5 py-4 shadow-editorial">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-xs font-semibold text-dn-navy sm:justify-between">
            {WORKFLOW_STEPS.map((step, idx) => (
              <React.Fragment key={step}>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-dn-bg px-2.5 py-1 text-dn-ink">
                  <span className="text-dn-blue">{idx + 1}.</span>
                  {step}
                </span>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <ArrowRight className="hidden h-3.5 w-3.5 text-dn-muted/70 sm:inline" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
