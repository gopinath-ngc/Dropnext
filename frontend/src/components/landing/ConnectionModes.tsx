import React from 'react';
import { Wifi, Globe2, CheckCircle2, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export const ConnectionModes: React.FC = () => {
  return (
    <section id="connection-modes" className="py-16 sm:py-20">
      <div className="dn-container">
        <div className="mx-auto max-w-2xl text-center">
          <span className="dn-section-eyebrow">Connection Modes</span>
          <h2 className="mt-4 font-display text-3xl font-extrabold text-dn-navy sm:text-4xl">
            Adaptable across local Wi-Fi and remote networks
          </h2>
          <p className="mt-3 text-base text-dn-muted">
            DropNext selects or lets you choose the right transport path while always telling you
            whether a connection is direct or relayed.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Card padding="lg" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-dn-blue/10 text-dn-blue">
                  <Wifi className="h-5 w-5" />
                </span>
                <Badge tone="blue">Mode A · Same Wi-Fi / LAN</Badge>
              </div>
              <h3 className="mt-5 font-heading text-xl font-bold text-dn-navy">
                Local Network Mode
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-dn-muted">
                Optimized when both devices share the same Wi-Fi router or Ethernet LAN. Local
                candidates are prioritized so traffic stays on your local network without consuming
                internet upload bandwidth.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-dn-ink">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dn-success" />
                  <span>No internet dependency once local signaling is reachable</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dn-success" />
                  <span>Full local-link throughput limited only by router &amp; disk speeds</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dn-success" />
                  <span>Foundation ready for desktop LAN mDNS/UDP discovery</span>
                </li>
              </ul>
            </div>
          </Card>

          <Card padding="lg" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-dn-purple/10 text-dn-purple">
                  <Globe2 className="h-5 w-5" />
                </span>
                <Badge tone="purple">Mode B · Remote Networks</Badge>
              </div>
              <h3 className="mt-5 font-heading text-xl font-bold text-dn-navy">
                Internet P2P Mode
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-dn-muted">
                Connects devices across different cities or networks using WebRTC ICE negotiation,
                configurable STUN servers for public address discovery, and optional TURN relay
                fallback when strict firewalls block direct paths.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-dn-ink">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dn-success" />
                  <span>DTLS-encrypted DataChannel transport end-to-end</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-dn-success" />
                  <span>Clearly distinguishes Direct (STUN) vs. Relayed (TURN) paths</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-dn-blue" />
                  <span className="text-dn-muted">
                    Symmetric NATs or corporate firewalls may require a TURN relay; DropNext never
                    claims 100% direct traversal on every network.
                  </span>
                </li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
};
