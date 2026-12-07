import type {
  ConnectionMode,
  ConnectionQuality,
  ConnectionTransportType,
  IceServerConfig,
} from '@/types';
import type { SignalingClient } from './signaling';

export interface PeerTelemetry {
  iceConnectionState: string;
  dataChannelState: string;
  transportType: ConnectionTransportType;
  quality: ConnectionQuality;
  rttMs: number | null;
}

function extractDtlsFingerprint(sdp: string | undefined): string {
  if (!sdp) return 'unknown';
  const match = sdp.match(/a=fingerprint:[^\r\n]+/i);
  return match ? match[0].trim().toLowerCase() : 'unknown';
}

export async function deriveSasCode(
  sessionId: string,
  localSdp: string | undefined,
  remoteSdp: string | undefined
): Promise<string> {
  const fpA = extractDtlsFingerprint(localSdp);
  const fpB = extractDtlsFingerprint(remoteSdp);
  const sorted = [fpA, fpB].sort();
  const input = new TextEncoder().encode(`${sessionId}|${sorted[0]}|${sorted[1]}`);
  const hashBuf = await crypto.subtle.digest('SHA-256', input);
  const bytes = new Uint8Array(hashBuf);
  const num = ((bytes[0] << 16) | (bytes[1] << 8) | bytes[2]) % 1_000_000;
  const padded = String(num).padStart(6, '0');
  return `${padded.slice(0, 3)}-${padded.slice(3, 6)}`;
}

function isPrivateOrLinkLocalIp(ip: string | undefined): boolean {
  if (!ip) return false;
  if (ip === '127.0.0.1' || ip === '::1') return true;
  if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('fe80:')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.endsWith('.local')) return true;
  return false;
}

export class WebRtcPeerManager {
  public pc: RTCPeerConnection;
  public dataChannel: RTCDataChannel | null = null;
  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  private remoteDescriptionSet = false;
  private statsTimer: number | null = null;
  private localSdpText: string | undefined;
  private remoteSdpText: string | undefined;

  constructor(
    private readonly sessionId: string,
    private readonly role: 'sender' | 'receiver',
    private readonly connectionMode: ConnectionMode,
    iceServers: IceServerConfig[],
    private readonly signaling: SignalingClient,
    private readonly callbacks: {
      onDataChannelOpen: (dc: RTCDataChannel) => void;
      onTelemetry: (telemetry: PeerTelemetry) => void;
      onSasDerived: (sasCode: string) => void;
      onDisconnected: () => void;
      onError: (message: string) => void;
    }
  ) {
    const rtcIceServers: RTCIceServer[] =
      connectionMode === 'local'
        ? [] // Local mode prioritizes direct LAN host/mDNS candidates with zero external dependency
        : iceServers.map((srv) => ({
            urls: srv.urls,
            ...(srv.username ? { username: srv.username } : {}),
            ...(srv.credential ? { credential: srv.credential } : {}),
          }));

    this.pc = new RTCPeerConnection({
      iceServers: rtcIceServers,
      iceCandidatePoolSize: 4,
    });

    this.pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      // In strict local mode, prefer host candidates; still allow prflx if needed
      if (this.connectionMode === 'local' && event.candidate.type === 'relay') {
        return;
      }
      void this.signaling
        .send(
          'webrtc:ice-candidate',
          {
            sessionId: this.sessionId,
            candidate: event.candidate.toJSON(),
          },
          this.sessionId
        )
        .catch(() => {
          // Ignore send errors if signaling already closed
        });
    };

    this.pc.oniceconnectionstatechange = () => {
      this.emitTelemetry();
      const state = this.pc.iceConnectionState;
      if (state === 'disconnected' || state === 'failed') {
        this.callbacks.onDisconnected();
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (this.pc.connectionState === 'failed') {
        this.callbacks.onError(
          'WebRTC peer connection failed. Both devices may be behind restrictive NAT/firewalls without a TURN relay.'
        );
      }
    };

    if (this.role === 'sender') {
      const dc = this.pc.createDataChannel('dropnext-data', {
        ordered: true,
      });
      this.attachDataChannel(dc);
    } else {
      this.pc.ondatachannel = (event) => {
        this.attachDataChannel(event.channel);
      };
    }

    this.startStatsPolling();
  }

  private attachDataChannel(dc: RTCDataChannel): void {
    this.dataChannel = dc;
    dc.binaryType = 'arraybuffer';
    dc.bufferedAmountLowThreshold = 2 * 1024 * 1024; // 2 MB low-water mark for high-speed streaming

    dc.onopen = () => {
      this.emitTelemetry();
      this.callbacks.onDataChannelOpen(dc);
    };

    dc.onclose = () => {
      this.emitTelemetry();
    };

    dc.onerror = () => {
      this.callbacks.onError('WebRTC DataChannel encountered a transport error.');
    };
  }

  async createAndSendOffer(): Promise<void> {
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    this.localSdpText = offer.sdp;
    await this.signaling.send(
      'webrtc:offer',
      {
        sessionId: this.sessionId,
        sdp: {
          type: 'offer',
          sdp: offer.sdp ?? '',
        },
      },
      this.sessionId
    );
  }

  async handleRemoteOffer(sdp: { type: 'offer' | 'answer'; sdp: string }): Promise<void> {
    this.remoteSdpText = sdp.sdp;
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
    this.remoteDescriptionSet = true;
    await this.flushPendingIce();

    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    this.localSdpText = answer.sdp;
    await this.signaling.send(
      'webrtc:answer',
      {
        sessionId: this.sessionId,
        sdp: {
          type: 'answer',
          sdp: answer.sdp ?? '',
        },
      },
      this.sessionId
    );

    const sas = await deriveSasCode(this.sessionId, this.localSdpText, this.remoteSdpText);
    this.callbacks.onSasDerived(sas);
  }

  async handleRemoteAnswer(sdp: { type: 'offer' | 'answer'; sdp: string }): Promise<void> {
    this.remoteSdpText = sdp.sdp;
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));
    this.remoteDescriptionSet = true;
    await this.flushPendingIce();

    const sas = await deriveSasCode(this.sessionId, this.localSdpText, this.remoteSdpText);
    this.callbacks.onSasDerived(sas);
  }

  async handleRemoteIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (!this.remoteDescriptionSet) {
      this.pendingIceCandidates.push(candidate);
      return;
    }
    try {
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch {
      // Ignore stale ICE candidates from previous negotiation
    }
  }

  private async flushPendingIce(): Promise<void> {
    while (this.pendingIceCandidates.length > 0) {
      const next = this.pendingIceCandidates.shift();
      if (next) {
        try {
          await this.pc.addIceCandidate(new RTCIceCandidate(next));
        } catch {
          // Ignore individual candidate error
        }
      }
    }
  }

  private startStatsPolling(): void {
    this.statsTimer = window.setInterval(() => {
      void this.pollStats();
    }, 1500);
  }

  private async pollStats(): Promise<void> {
    if (this.pc.connectionState === 'closed') return;
    try {
      const stats = await this.pc.getStats();
      let selectedPair: Record<string, unknown> | null = null;
      const candidates = new Map<string, Record<string, unknown>>();

      stats.forEach((report) => {
        if (report.type === 'local-candidate' || report.type === 'remote-candidate') {
          candidates.set(report.id, report as unknown as Record<string, unknown>);
        } else if (
          report.type === 'candidate-pair' &&
          (report.state === 'succeeded' || report.nominated)
        ) {
          selectedPair = report as unknown as Record<string, unknown>;
        }
      });

      let transportType: ConnectionTransportType = 'unknown';
      let rttMs: number | null = null;
      let quality: ConnectionQuality = 'unknown';

      if (selectedPair) {
        const pair = selectedPair as Record<string, unknown>;
        if (typeof pair.currentRoundTripTime === 'number') {
          rttMs = Math.round(pair.currentRoundTripTime * 1000);
          if (rttMs < 30) quality = 'excellent';
          else if (rttMs < 100) quality = 'good';
          else if (rttMs < 220) quality = 'fair';
          else quality = 'poor';
        }

        const local = candidates.get(String(pair.localCandidateId));
        const remote = candidates.get(String(pair.remoteCandidateId));
        const localType = String(local?.candidateType ?? '');
        const remoteType = String(remote?.candidateType ?? '');

        if (localType === 'relay' || remoteType === 'relay') {
          transportType = 'relayed-turn';
        } else if (
          localType === 'host' &&
          remoteType === 'host' &&
          (isPrivateOrLinkLocalIp(String(local?.address ?? '')) ||
            isPrivateOrLinkLocalIp(String(remote?.address ?? '')))
        ) {
          transportType = 'direct-lan';
        } else if (localType || remoteType) {
          transportType = 'direct-stun';
        }
      }

      this.callbacks.onTelemetry({
        iceConnectionState: this.pc.iceConnectionState,
        dataChannelState: this.dataChannel?.readyState ?? 'connecting',
        transportType,
        quality,
        rttMs,
      });
    } catch {
      // Ignore transient stats error
    }
  }

  private emitTelemetry(): void {
    void this.pollStats();
  }

  close(): void {
    if (this.statsTimer !== null) {
      window.clearInterval(this.statsTimer);
      this.statsTimer = null;
    }
    try {
      this.dataChannel?.close();
    } catch {
      // Ignore
    }
    try {
      this.pc.close();
    } catch {
      // Ignore
    }
  }
}
