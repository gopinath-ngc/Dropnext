import type { FileMetadata, IceServerConfig, NearbyPeerInfo } from '../types/transfer.js';

export type SignalingMessageType =
  | 'ping'
  | 'pong'
  | 'error'
  | 'session:create'
  | 'session:created'
  | 'session:join'
  | 'session:joined'
  | 'session:approve'
  | 'session:approved'
  | 'session:cancel'
  | 'session:cancelled'
  | 'session:reconnect'
  | 'session:expired'
  | 'peer:joined'
  | 'peer:disconnected'
  | 'peer:reconnected'
  | 'peer:sas-confirm'
  | 'peer:sas-confirmed'
  | 'webrtc:offer'
  | 'webrtc:answer'
  | 'webrtc:ice-candidate'
  | 'nearby:announce'
  | 'nearby:peers'
  | 'nearby:invite'
  | 'nearby:invited';

export interface SignalingEnvelope<TPayload = unknown> {
  type: SignalingMessageType;
  sessionId?: string;
  timestamp: string;
  payload: TPayload;
}

export interface SignalingErrorPayload {
  code: string;
  message: string;
}

export interface SessionCreatedPayload {
  sessionId: string;
  pairingCode: string;
  sessionToken: string;
  peerToken: string;
  invitationPath: string;
  expiresAt: string;
  passwordProtected: boolean;
  iceServers: IceServerConfig[];
}

export interface SessionJoinedPayload {
  sessionId: string;
  peerToken: string;
  senderDeviceName: string;
  receiverDeviceName: string;
  files: FileMetadata[];
  totalBytes: number;
  connectionMode: 'auto' | 'local' | 'internet';
  requireReceiverApproval: boolean;
  expiresAt: string;
  iceServers: IceServerConfig[];
}

export interface PeerJoinedPayload {
  sessionId: string;
  receiverDeviceName: string;
}

export interface WebRtcSdpPayload {
  sessionId: string;
  sdp: {
    type: 'offer' | 'answer';
    sdp: string;
  };
}

export interface WebRtcIceCandidatePayload {
  sessionId: string;
  candidate: {
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
    usernameFragment?: string | null;
  };
}

export interface NearbyPeersPayload {
  peers: NearbyPeerInfo[];
}
