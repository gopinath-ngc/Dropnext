import type { WebSocket } from 'ws';
import type {
  ConnectionMode,
  FileMetadata,
  SessionExpiryMinutes,
} from '../../../shared/types/transfer.js';
import {
  constantTimeEqual,
  generatePairingCode,
  generateSessionId,
  generateToken,
  hashPassword,
  verifyPassword,
} from '../security/tokens.js';

export interface ManagedSession {
  id: string;
  pairingCode: string;
  sessionToken: string;
  senderPeerToken: string;
  receiverPeerToken: string | null;
  senderDeviceName: string;
  receiverDeviceName: string | null;
  files: FileMetadata[];
  totalBytes: number;
  connectionMode: ConnectionMode;
  expiryMinutes: SessionExpiryMinutes;
  requireReceiverApproval: boolean;
  passwordHash: string | null;
  approved: boolean;
  failedJoinAttempts: number;
  createdAt: number;
  expiresAt: number;
  senderSocket: WebSocket | null;
  receiverSocket: WebSocket | null;
}

export interface CreateSessionInput {
  senderDeviceName: string;
  files: FileMetadata[];
  totalBytes: number;
  connectionMode: ConnectionMode;
  expiryMinutes: SessionExpiryMinutes;
  requireReceiverApproval: boolean;
  password?: string;
  senderSocket: WebSocket;
}

export class SessionError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'SessionError';
  }
}

export class SessionManager {
  private sessions = new Map<string, ManagedSession>();
  private codeToSessionId = new Map<string, string>();
  private socketBinding = new WeakMap<WebSocket, { sessionId: string; role: 'sender' | 'receiver' }>();

  createSession(input: CreateSessionInput): ManagedSession {
    const id = generateSessionId();
    let pairingCode = generatePairingCode();
    while (this.codeToSessionId.has(pairingCode)) {
      pairingCode = generatePairingCode();
    }

    const sessionToken = generateToken(24);
    const senderPeerToken = generateToken(24);
    const now = Date.now();
    const expiresAt = now + input.expiryMinutes * 60 * 1000;

    const computedTotal = input.files.reduce((sum, f) => sum + f.size, 0);

    const session: ManagedSession = {
      id,
      pairingCode,
      sessionToken,
      senderPeerToken,
      receiverPeerToken: null,
      senderDeviceName: input.senderDeviceName,
      receiverDeviceName: null,
      files: input.files,
      totalBytes: computedTotal,
      connectionMode: input.connectionMode,
      expiryMinutes: input.expiryMinutes,
      requireReceiverApproval: input.requireReceiverApproval,
      passwordHash: input.password ? hashPassword(input.password) : null,
      approved: !input.requireReceiverApproval,
      failedJoinAttempts: 0,
      createdAt: now,
      expiresAt,
      senderSocket: input.senderSocket,
      receiverSocket: null,
    };

    this.sessions.set(id, session);
    this.codeToSessionId.set(pairingCode, id);
    this.socketBinding.set(input.senderSocket, { sessionId: id, role: 'sender' });

    return session;
  }

  joinSession(params: {
    pairingCode: string;
    sessionToken?: string;
    receiverDeviceName: string;
    password?: string;
    receiverSocket: WebSocket;
  }): ManagedSession {
    const normalizedCode = params.pairingCode.trim().toUpperCase();
    const sessionId = this.codeToSessionId.get(normalizedCode);
    if (!sessionId) {
      throw new SessionError('INVALID_PAIRING_CODE', 'Invalid or unknown pairing code.');
    }

    const session = this.sessions.get(sessionId);
    if (!session) {
      this.codeToSessionId.delete(normalizedCode);
      throw new SessionError('SESSION_NOT_FOUND', 'Transfer session could not be found.');
    }

    if (Date.now() > session.expiresAt) {
      this.deleteSession(session.id);
      throw new SessionError('SESSION_EXPIRED', 'This transfer session has expired.');
    }

    if (session.failedJoinAttempts >= 8) {
      throw new SessionError(
        'TOO_MANY_ATTEMPTS',
        'Too many invalid join attempts for this session.'
      );
    }

    if (params.sessionToken && !constantTimeEqual(params.sessionToken, session.sessionToken)) {
      session.failedJoinAttempts += 1;
      throw new SessionError('INVALID_CREDENTIALS', 'Invalid invitation session token.');
    }

    if (session.passwordHash) {
      if (!params.password) {
        throw new SessionError('PASSWORD_REQUIRED', 'This session is password-protected.');
      }
      if (!verifyPassword(params.password, session.passwordHash)) {
        session.failedJoinAttempts += 1;
        throw new SessionError('INVALID_PASSWORD', 'Incorrect session password.');
      }
    }

    if (session.receiverSocket && session.receiverSocket.readyState === 1) {
      throw new SessionError(
        'SESSION_BUSY',
        'Another receiver is already connected to this transfer session.'
      );
    }

    session.receiverDeviceName = params.receiverDeviceName;
    session.receiverPeerToken = generateToken(24);
    session.receiverSocket = params.receiverSocket;
    this.socketBinding.set(params.receiverSocket, { sessionId: session.id, role: 'receiver' });

    return session;
  }

  reconnectPeer(params: {
    sessionId: string;
    role: 'sender' | 'receiver';
    peerToken: string;
    socket: WebSocket;
  }): ManagedSession {
    const session = this.sessions.get(params.sessionId);
    if (!session) {
      throw new SessionError('SESSION_NOT_FOUND', 'Transfer session no longer exists.');
    }
    if (Date.now() > session.expiresAt) {
      this.deleteSession(session.id);
      throw new SessionError('SESSION_EXPIRED', 'This transfer session has expired.');
    }

    const expectedToken =
      params.role === 'sender' ? session.senderPeerToken : session.receiverPeerToken;
    if (!expectedToken || !constantTimeEqual(params.peerToken, expectedToken)) {
      throw new SessionError('UNAUTHORIZED_RECONNECT', 'Invalid peer recovery credentials.');
    }

    if (params.role === 'sender') {
      session.senderSocket = params.socket;
    } else {
      session.receiverSocket = params.socket;
    }
    this.socketBinding.set(params.socket, { sessionId: session.id, role: params.role });
    return session;
  }

  getAuthorizedSession(
    sessionId: string,
    socket: WebSocket
  ): { session: ManagedSession; role: 'sender' | 'receiver' } {
    const binding = this.socketBinding.get(socket);
    if (!binding || binding.sessionId !== sessionId) {
      throw new SessionError('UNAUTHORIZED', 'You are not authorized for this session.');
    }
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new SessionError('SESSION_NOT_FOUND', 'Transfer session no longer exists.');
    }
    if (Date.now() > session.expiresAt) {
      this.deleteSession(session.id);
      throw new SessionError('SESSION_EXPIRED', 'This transfer session has expired.');
    }
    return { session, role: binding.role };
  }

  getBindingForSocket(socket: WebSocket): { sessionId: string; role: 'sender' | 'receiver' } | null {
    return this.socketBinding.get(socket) ?? null;
  }

  getSession(sessionId: string): ManagedSession | undefined {
    return this.sessions.get(sessionId);
  }

  handleDisconnect(socket: WebSocket): {
    session: ManagedSession;
    role: 'sender' | 'receiver';
  } | null {
    const binding = this.socketBinding.get(socket);
    if (!binding) return null;
    this.socketBinding.delete(socket);
    const session = this.sessions.get(binding.sessionId);
    if (!session) return null;

    if (binding.role === 'sender' && session.senderSocket === socket) {
      session.senderSocket = null;
    } else if (binding.role === 'receiver' && session.receiverSocket === socket) {
      session.receiverSocket = null;
    }
    return { session, role: binding.role };
  }

  deleteSession(sessionId: string): ManagedSession | undefined {
    const session = this.sessions.get(sessionId);
    if (!session) return undefined;
    this.codeToSessionId.delete(session.pairingCode);
    this.sessions.delete(sessionId);
    return session;
  }

  purgeExpired(): ManagedSession[] {
    const now = Date.now();
    const expired: ManagedSession[] = [];
    for (const session of this.sessions.values()) {
      if (now > session.expiresAt) {
        this.deleteSession(session.id);
        expired.push(session);
      }
    }
    return expired;
  }

  getActiveSessionCount(): number {
    return this.sessions.size;
  }
}
