import { z } from 'zod';
import { sanitizeFileName, sanitizeRelativePath } from '../../../shared/validation/session.js';

export const FileMetadataSchema = z.object({
  id: z.string().min(1).max(128),
  name: z.string().min(1).max(255).transform(sanitizeFileName),
  relativePath: z
    .string()
    .max(512)
    .optional()
    .transform((v) => sanitizeRelativePath(v)),
  size: z.number().int().nonnegative().max(1024 * 1024 * 1024 * 1024), // up to 1 TB metadata descriptor
  mimeType: z.string().max(128).default('application/octet-stream'),
  lastModified: z.number().nonnegative(),
  sha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .optional(),
});

export const SessionCreateSchema = z.object({
  senderDeviceName: z.string().trim().min(1).max(64),
  files: z.array(FileMetadataSchema).min(1).max(10000),
  totalBytes: z.number().int().nonnegative(),
  connectionMode: z.enum(['auto', 'local', 'internet']),
  expiryMinutes: z.union([z.literal(15), z.literal(60), z.literal(360), z.literal(1440)]),
  requireReceiverApproval: z.boolean(),
  password: z.string().min(4).max(128).optional(),
});

export const SessionJoinSchema = z.object({
  pairingCode: z
    .string()
    .trim()
    .min(4)
    .max(32)
    .transform((v) => v.toUpperCase()),
  sessionToken: z.string().trim().min(8).max(128).optional(),
  receiverDeviceName: z.string().trim().min(1).max(64),
  password: z.string().max(128).optional(),
});

export const SessionApproveSchema = z.object({
  sessionId: z.string().uuid(),
  approved: z.boolean(),
  reason: z.string().max(240).optional(),
});

export const SessionCancelSchema = z.object({
  sessionId: z.string().uuid(),
  reason: z.string().max(240).optional(),
});

export const SessionReconnectSchema = z.object({
  sessionId: z.string().uuid(),
  role: z.enum(['sender', 'receiver']),
  peerToken: z.string().min(16).max(128),
});

export const WebRtcSdpSchema = z.object({
  sessionId: z.string().uuid(),
  sdp: z.object({
    type: z.enum(['offer', 'answer']),
    sdp: z.string().min(10).max(65536),
  }),
});

export const WebRtcIceCandidateSchema = z.object({
  sessionId: z.string().uuid(),
  candidate: z.object({
    candidate: z.string().max(2048),
    sdpMid: z.string().max(64).nullable().optional(),
    sdpMLineIndex: z.number().int().nonnegative().max(64).nullable().optional(),
    usernameFragment: z.string().max(256).nullable().optional(),
  }),
});

export const PeerSasConfirmSchema = z.object({
  sessionId: z.string().uuid(),
  confirmed: z.boolean(),
  sasCode: z.string().min(4).max(32),
});

export const NearbyAnnounceSchema = z.object({
  deviceName: z.string().trim().min(1).max(64),
  platformHint: z.string().trim().max(48).default('Web Browser'),
});

export const NearbyInviteSchema = z.object({
  targetPeerId: z.string().min(1).max(128),
  pairingCode: z.string().min(4).max(32),
  sessionToken: z.string().min(8).max(128),
  senderDeviceName: z.string().trim().min(1).max(64),
  totalBytes: z.number().nonnegative(),
  fileCount: z.number().int().positive(),
});

export const SignalingEnvelopeSchema = z.object({
  type: z.string().min(1).max(64),
  sessionId: z.string().uuid().optional(),
  timestamp: z.string().optional(),
  payload: z.unknown(),
});
