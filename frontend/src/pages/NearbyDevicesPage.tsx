import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radar, Laptop, Wifi, Info, RefreshCw, Send } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useTransferContext } from '@/context/TransferContext';
import type { NearbyPeerInfo } from '@/types';
import type { NearbyPeersPayload } from '@shared/protocol/signaling';

export const NearbyDevicesPage: React.FC = () => {
  const { signaling, settings } = useTransferContext();
  const [peers, setPeers] = useState<NearbyPeerInfo[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const announce = async () => {
    setError(null);
    try {
      await signaling.connect();
      setConnected(true);
      await signaling.send('nearby:announce', {
        deviceName: settings.deviceName,
        platformHint: navigator.platform || 'Web Browser',
      });
    } catch (err) {
      setConnected(false);
      setError(err instanceof Error ? err.message : 'Unable to reach signaling server.');
    }
  };

  useEffect(() => {
    const unsub = signaling.on('nearby:peers', (env) => {
      const payload = env.payload as NearbyPeersPayload;
      setPeers(payload.peers);
    });
    void announce();
    return () => {
      unsub();
    };
  }, [signaling, settings.deviceName]);

  return (
    <AppLayout
      title="Nearby Devices"
      subtitle="Discover other devices currently open on your local signaling network."
    >
      <div className="space-y-6">
        <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-dn-blue/10 text-dn-blue">
              <Radar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-dn-navy">
                Announced as: {settings.deviceName}
              </p>
              <p className="text-xs text-dn-muted">
                {connected
                  ? 'Visible to other devices open on this Nearby screen'
                  : 'Not connected to signaling room'}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void announce()}
          >
            Refresh Discovery
          </Button>
        </Card>

        {error && (
          <div className="rounded-xl border border-dn-error/30 bg-dn-error/10 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {peers.length === 0 ? (
          <Card padding="lg" className="text-center">
            <Wifi className="mx-auto h-10 w-10 text-dn-muted/60" />
            <h2 className="mt-3 font-heading text-base font-bold text-dn-navy">
              No other nearby DropNext tabs detected
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-dn-muted">
              Open DropNext &rarr; Nearby Devices on another phone or laptop using the same local
              signaling server URL (`http://&lt;your-pc-ip&gt;:5173/nearby`) to see it appear
              automatically.
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {peers.map((peer) => (
              <Card key={peer.id} padding="md" className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-dn-purple/10 text-dn-purple">
                    <Laptop className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-dn-navy">{peer.deviceName}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge tone={peer.sameSubnetHint ? 'success' : 'neutral'}>
                        {peer.sameSubnetHint ? 'Same Wi-Fi / LAN' : 'Remote Network'}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Link to="/send">
                  <Button variant="primary" size="sm" leftIcon={<Send className="h-3.5 w-3.5" />}>
                    Send
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        )}

        <Card padding="md" className="border-dn-blue/20 bg-dn-bg/60">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-dn-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-dn-blue" />
            <span>
              <strong>Browser Limitation Disclosure:</strong> Standard web browsers cannot scan raw
              LAN subnets via UDP/mDNS broadcasts for security reasons. DropNext provides
              signaling-assisted local subnet discovery in browsers and reserves native mDNS/UDP
              discovery for the future desktop app (`desktop/`).
            </span>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
};
