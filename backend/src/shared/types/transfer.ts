export type ConnectionMode = 'auto' | 'local' | 'internet';
export type SessionExpiryMinutes = 15 | 60 | 360 | 1440;

export interface FileMetadata {
  id: string;
  name: string;
  relativePath?: string;
  size: number;
  mimeType: string;
  lastModified: number;
  sha256?: string;
}

export interface IceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export type TransferStatus =
  | 'waiting_for_peer'
  | 'awaiting_approval'
  | 'connecting'
  | 'transferring'
  | 'verifying'
  | 'paused'
  | 'recovering'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'rejected'
  | 'expired';

export interface TransferSession {
  id: string;
  role: 'sender' | 'receiver';
  status: TransferStatus;
  connectionMode: ConnectionMode;
  expiryMinutes: SessionExpiryMinutes;
  requireReceiverApproval: boolean;
  passwordProtected: boolean;
  senderDeviceName: string;
  receiverDeviceName?: string;
  files: FileMetadata[];
  totalBytes: number;
  createdAt: string;
  expiresAt: string;
  credentials?: {
    sessionId: string;
    pairingCode: string;
    sessionToken: string;
    invitationUrl: string;
    expiresAt: string;
    passwordProtected: boolean;
  };
}

export type ConnectionTransportType =
  | 'unknown'
  | 'direct-lan'
  | 'direct-stun'
  | 'relayed-turn';

export type ConnectionQuality = 'unknown' | 'excellent' | 'good' | 'fair' | 'poor';

export interface PeerConnection {
  peerId: string;
  deviceName: string;
  verified: boolean;
  transportType: ConnectionTransportType;
  quality: ConnectionQuality;
  iceConnectionState: string;
  dataChannelState: string;
  sasVerificationCode?: string;
  rttMs?: number;
}

export interface TransferFileProgress {
  fileId: string;
  fileName: string;
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
  status: 'waiting_for_peer' | 'transferring' | 'verifying' | 'completed' | 'failed';
  expectedSha256?: string;
  actualSha256?: string;
  sha256Verified?: boolean;
}

export interface TransferProgress {
  sessionId: string;
  status: TransferStatus;
  bytesTransferred: number;
  totalBytes: number;
  percentage: number;
  currentSpeedBps: number;
  averageSpeedBps: number;
  peakSpeedBps: number;
  estimatedRemainingSeconds: number | null;
  completedFilesCount: number;
  totalFilesCount: number;
  currentFileId: string | null;
  files: TransferFileProgress[];
}

export interface TransferHistoryEntry {
  id: string;
  sessionId: string;
  role: 'sent' | 'received';
  peerDeviceName: string;
  files: Array<{ name: string; size: number; sha256Verified?: boolean }>;
  totalBytes: number;
  durationSeconds: number;
  averageSpeedBps: number;
  status: 'completed' | 'failed' | 'cancelled';
  connectionType: ConnectionTransportType;
  timestamp: string;
}

export interface NearbyPeerInfo {
  id: string;
  deviceName: string;
  platformHint: string;
  connectedAt: string;
  sameSubnetHint: boolean;
}
