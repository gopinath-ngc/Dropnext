import type { Server as HttpServer, IncomingMessage } from 'node:http';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import type { SignalingMessageType } from '../../../shared/protocol/signaling.js';
import type { NearbyPeerInfo } from '../../../shared/types/transfer.js';
import { buildIceServersForSession } from '../config/env.js';
import { isWebSocketOriginAllowed } from '../middleware/security.js';
import { SessionError, SessionManager } from '../sessions/sessionManager.js';
import { log } from '../utils/logger.js';
import {
  NearbyAnnounceSchema,
  NearbyInviteSchema,
  PeerSasConfirmSchema,
  SessionApproveSchema,
  SessionCancelSchema,
  SessionCreateSchema,
  SessionJoinSchema,
  SessionReconnectSchema,
  SignalingEnvelopeSchema,
  WebRtcIceCandidateSchema,
  WebRtcSdpSchema,
} from '../validation/schemas.js';

interface NearbyClientRecord {
  id: string;
  socket: WebSocket;
  deviceName: string;
  platformHint: string;
  ipSubnet: string;
  connectedAt: string;
}

function sendJson(socket: WebSocket | null, type: SignalingMessageType, payload: unknown, sessionId?: string): void {
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  socket.send(
    JSON.stringify({
      type,
      sessionId,
      timestamp: new Date().toISOString(),
      payload,
    })
  );
}

function extractIpSubnet(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : undefined) ||
    req.socket.remoteAddress ||
    'unknown';
  const normalized = rawIp.replace(/^::ffff:/, '');
  if (normalized === '::1' || normalized === '127.0.0.1') {
    return 'local-loopback';
  }
  const parts = normalized.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.${parts[2]}`;
  }
  return normalized.slice(0, 16);
}

export function attachSignalingServer(httpServer: HttpServer, sessionManager: SessionManager) {
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: 256 * 1024, // Signaling messages only; file data never crosses WebSocket
  });

  const nearbyPeers = new Map<WebSocket, NearbyClientRecord>();
  const messageWindows = new WeakMap<WebSocket, { count: number; resetAt: number }>();

  const broadcastNearbyPeers = () => {
    for (const [sock, current] of nearbyPeers.entries()) {
      const peers: NearbyPeerInfo[] = [];
      for (const [otherSock, other] of nearbyPeers.entries()) {
        if (otherSock === sock || otherSock.readyState !== WebSocket.OPEN) continue;
        peers.push({
          id: other.id,
          deviceName: other.deviceName,
          platformHint: other.platformHint,
          connectedAt: other.connectedAt,
          sameSubnetHint:
            other.ipSubnet === current.ipSubnet ||
            other.ipSubnet === 'local-loopback' ||
            current.ipSubnet === 'local-loopback',
        });
      }
      sendJson(sock, 'nearby:peers', { peers });
    }
  };

  httpServer.on('upgrade', (request, socket, head) => {
    const urlPath = (request.url ?? '').split('?')[0];
    if (urlPath !== '/ws') {
      socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
      socket.destroy();
      return;
    }

    if (!isWebSocketOriginAllowed(request)) {
      log('warn', 'Blocked WebSocket upgrade from disallowed origin', {
        origin: request.headers.origin ?? 'none',
      });
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    const ipSubnet = extractIpSubnet(req);
    messageWindows.set(ws, { count: 0, resetAt: Date.now() + 10_000 });

    ws.on('message', (rawData) => {
      // Rate-limit individual WebSocket messages while allowing smooth ICE trickling
      const now = Date.now();
      const win = messageWindows.get(ws) ?? { count: 0, resetAt: now + 10_000 };
      if (now > win.resetAt) {
        win.count = 0;
        win.resetAt = now + 10_000;
      }
      win.count += 1;
      messageWindows.set(ws, win);
      if (win.count > 200) {
        sendJson(ws, 'error', {
          code: 'RATE_LIMITED',
          message: 'Signaling message rate limit exceeded. Slow down and retry.',
        });
        return;
      }

      let parsedRaw: unknown;
      try {
        parsedRaw = JSON.parse(rawData.toString());
      } catch {
        sendJson(ws, 'error', { code: 'INVALID_JSON', message: 'Malformed signaling JSON payload.' });
        return;
      }

      const envResult = SignalingEnvelopeSchema.safeParse(parsedRaw);
      if (!envResult.success) {
        sendJson(ws, 'error', {
          code: 'INVALID_ENVELOPE',
          message: 'Signaling message failed envelope validation.',
        });
        return;
      }

      const { type, payload } = envResult.data;

      try {
        switch (type) {
          case 'ping': {
            sendJson(ws, 'pong', { ok: true });
            break;
          }

          case 'session:create': {
            const data = SessionCreateSchema.parse(payload);
            const session = sessionManager.createSession({
              ...data,
              senderSocket: ws,
            });
            const iceServers = buildIceServersForSession(session.id);
            const invitationPath = `/receive?code=${encodeURIComponent(session.pairingCode)}&token=${encodeURIComponent(session.sessionToken)}`;

            log('info', 'Transfer session created', {
              sessionId: session.id,
              fileCount: session.files.length,
              totalBytes: session.totalBytes,
              connectionMode: session.connectionMode,
              expiryMinutes: session.expiryMinutes,
            });

            sendJson(
              ws,
              'session:created',
              {
                sessionId: session.id,
                pairingCode: session.pairingCode,
                sessionToken: session.sessionToken,
                peerToken: session.senderPeerToken,
                invitationPath,
                expiresAt: new Date(session.expiresAt).toISOString(),
                passwordProtected: Boolean(session.passwordHash),
                iceServers,
              },
              session.id
            );
            break;
          }

          case 'session:join': {
            const data = SessionJoinSchema.parse(payload);
            const session = sessionManager.joinSession({
              pairingCode: data.pairingCode,
              sessionToken: data.sessionToken,
              receiverDeviceName: data.receiverDeviceName,
              password: data.password,
              receiverSocket: ws,
            });

            const iceServers = buildIceServersForSession(session.id);
            log('info', 'Receiver joined transfer session', {
              sessionId: session.id,
              receiverDeviceName: session.receiverDeviceName,
            });

            sendJson(
              ws,
              'session:joined',
              {
                sessionId: session.id,
                peerToken: session.receiverPeerToken,
                senderDeviceName: session.senderDeviceName,
                receiverDeviceName: session.receiverDeviceName,
                files: session.files,
                totalBytes: session.totalBytes,
                connectionMode: session.connectionMode,
                requireReceiverApproval: session.requireReceiverApproval,
                expiresAt: new Date(session.expiresAt).toISOString(),
                iceServers,
              },
              session.id
            );

            sendJson(
              session.senderSocket,
              'peer:joined',
              {
                sessionId: session.id,
                receiverDeviceName: session.receiverDeviceName,
              },
              session.id
            );
            break;
          }

          case 'session:approve': {
            const data = SessionApproveSchema.parse(payload);
            const { session, role } = sessionManager.getAuthorizedSession(data.sessionId, ws);
            if (role !== 'receiver') {
              throw new SessionError('FORBIDDEN', 'Only the receiver can approve or reject a transfer.');
            }
            session.approved = data.approved;
            sendJson(
              session.senderSocket,
              'session:approved',
              {
                sessionId: session.id,
                approved: data.approved,
                reason: data.reason,
              },
              session.id
            );
            if (!data.approved) {
              sessionManager.deleteSession(session.id);
            }
            break;
          }

          case 'session:cancel': {
            const data = SessionCancelSchema.parse(payload);
            const { session, role } = sessionManager.getAuthorizedSession(data.sessionId, ws);
            const peerSocket = role === 'sender' ? session.receiverSocket : session.senderSocket;
            sendJson(
              peerSocket,
              'session:cancelled',
              { sessionId: session.id, by: role, reason: data.reason },
              session.id
            );
            sessionManager.deleteSession(session.id);
            break;
          }

          case 'session:reconnect': {
            const data = SessionReconnectSchema.parse(payload);
            const session = sessionManager.reconnectPeer({
              sessionId: data.sessionId,
              role: data.role,
              peerToken: data.peerToken,
              socket: ws,
            });
            const peerSocket = data.role === 'sender' ? session.receiverSocket : session.senderSocket;
            sendJson(
              peerSocket,
              'peer:reconnected',
              { sessionId: session.id, by: data.role },
              session.id
            );
            sendJson(
              ws,
              'peer:reconnected',
              { sessionId: session.id, by: data.role },
              session.id
            );
            break;
          }

          case 'webrtc:offer':
          case 'webrtc:answer': {
            const data = WebRtcSdpSchema.parse(payload);
            const { session, role } = sessionManager.getAuthorizedSession(data.sessionId, ws);
            const target = role === 'sender' ? session.receiverSocket : session.senderSocket;
            if (!target || target.readyState !== WebSocket.OPEN) {
              sendJson(
                ws,
                'error',
                { code: 'PEER_OFFLINE', message: 'Peer is currently disconnected from signaling.' },
                session.id
              );
              return;
            }
            sendJson(target, type, data, session.id);
            break;
          }

          case 'webrtc:ice-candidate': {
            const data = WebRtcIceCandidateSchema.parse(payload);
            const { session, role } = sessionManager.getAuthorizedSession(data.sessionId, ws);
            const target = role === 'sender' ? session.receiverSocket : session.senderSocket;
            sendJson(target, 'webrtc:ice-candidate', data, session.id);
            break;
          }

          case 'peer:sas-confirm': {
            const data = PeerSasConfirmSchema.parse(payload);
            const { session, role } = sessionManager.getAuthorizedSession(data.sessionId, ws);
            const target = role === 'sender' ? session.receiverSocket : session.senderSocket;
            sendJson(
              target,
              'peer:sas-confirmed',
              { sessionId: session.id, by: role, confirmed: data.confirmed, sasCode: data.sasCode },
              session.id
            );
            break;
          }

          case 'nearby:announce': {
            const data = NearbyAnnounceSchema.parse(payload);
            const existing = nearbyPeers.get(ws);
            nearbyPeers.set(ws, {
              id: existing?.id ?? crypto.randomUUID().slice(0, 8),
              socket: ws,
              deviceName: data.deviceName,
              platformHint: data.platformHint,
              ipSubnet,
              connectedAt: existing?.connectedAt ?? new Date().toISOString(),
            });
            broadcastNearbyPeers();
            break;
          }

          case 'nearby:invite': {
            const data = NearbyInviteSchema.parse(payload);
            for (const record of nearbyPeers.values()) {
              if (record.id === data.targetPeerId && record.socket.readyState === WebSocket.OPEN) {
                sendJson(record.socket, 'nearby:invited', {
                  pairingCode: data.pairingCode,
                  sessionToken: data.sessionToken,
                  senderDeviceName: data.senderDeviceName,
                  totalBytes: data.totalBytes,
                  fileCount: data.fileCount,
                });
                break;
              }
            }
            break;
          }

          default:
            sendJson(ws, 'error', {
              code: 'UNSUPPORTED_MESSAGE',
              message: `Unknown signaling message type: ${type}`,
            });
        }
      } catch (err) {
        if (err instanceof SessionError) {
          sendJson(ws, 'error', { code: err.code, message: err.message });
        } else {
          log('warn', 'Signaling message error', {
            type,
            error: err instanceof Error ? err.message : 'Unknown error',
          });
          sendJson(ws, 'error', {
            code: 'VALIDATION_ERROR',
            message: err instanceof Error ? err.message : 'Invalid signaling request.',
          });
        }
      }
    });

    ws.on('close', () => {
      if (nearbyPeers.delete(ws)) {
        broadcastNearbyPeers();
      }
      const disconnected = sessionManager.handleDisconnect(ws);
      if (disconnected) {
        const { session, role } = disconnected;
        const other = role === 'sender' ? session.receiverSocket : session.senderSocket;
        sendJson(
          other,
          'peer:disconnected',
          { sessionId: session.id, by: role },
          session.id
        );
      }
    });
  });

  const sweepTimer = setInterval(() => {
    const expiredList = sessionManager.purgeExpired();
    for (const session of expiredList) {
      sendJson(session.senderSocket, 'session:expired', { sessionId: session.id }, session.id);
      sendJson(session.receiverSocket, 'session:expired', { sessionId: session.id }, session.id);
    }
  }, 15_000);

  sweepTimer.unref();

  return { wss, sweepTimer };
}
