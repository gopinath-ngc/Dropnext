import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Globe } from 'lucide-react';
import { DropNextLogo } from '@/components/brand/DropNextLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-dn-navy/10 bg-dn-navy text-slate-300">
      <div className="dn-container py-12 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link to="/" className="inline-block">
              <DropNextLogo mode="full" variant="dark" size="md" />
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              <strong className="font-semibold text-white">Share Big Files. Instantly.</strong>{' '}
              DropNext connects your devices directly over encrypted WebRTC DataChannels so large
              videos, archives, and project folders move peer-to-peer without cloud storage.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <ShieldCheck className="h-3.5 w-3.5 text-dn-success" />
                No Cloud Storage
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <Lock className="h-3.5 w-3.5 text-dn-blue" />
                DTLS Encrypted
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                <Globe className="h-3.5 w-3.5 text-purple-300" />
                LAN &amp; Internet P2P
              </span>
            </div>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Transfer
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/send" className="transition-colors hover:text-white">
                  Create a Transfer (Sender)
                </Link>
              </li>
              <li>
                <Link to="/receive" className="transition-colors hover:text-white">
                  Join a Transfer (Receiver)
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="transition-colors hover:text-white">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#connection-modes" className="transition-colors hover:text-white">
                  Connection Modes
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-white">
              Trust &amp; Architecture
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="/#privacy" className="transition-colors hover:text-white">
                  Privacy &amp; Signaling Policy
                </a>
              </li>
              <li>
                <a href="/#faq" className="transition-colors hover:text-white">
                  Technical FAQ
                </a>
              </li>
              <li className="text-xs text-slate-400">
                Phase 1 Foundation Build (v0.1.0)
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            DropNext — Direct Peer-to-Peer Large File Transfer. Actual speeds depend on network
            bandwidth, hardware, and browser filesystem capabilities.
          </p>
          <p>&copy; {new Date().getFullYear()} DropNext Project</p>
        </div>
      </div>
    </footer>
  );
};
