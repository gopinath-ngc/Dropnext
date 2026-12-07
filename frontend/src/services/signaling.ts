import type { SignalingEnvelope, SignalingMessageType } from '@shared/protocol/signaling';

export type SignalingListener = (envelope: SignalingEnvelope<unknown>) => void;

export function resolveSignalingWsUrl(): string {
  const configured = import.meta.env.VITE_SIGNALING_WS_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim();
  }
  if (typeof window === 'undefined') {
    return 'ws://localhost:4000/ws';
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.hostname || 'localhost';
  return `${protocol}//${host}:4000/ws`;
}

export function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/$/, '');
  }
  if (typeof window === 'undefined') {
    return 'http://localhost:4000';
  }
  const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
  const host = window.location.hostname || 'localhost';
  return `${protocol}//${host}:4000`;
}

export class SignalingClient {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<SignalingListener>>();
  private anyListeners = new Set<SignalingListener>();
  private heartbeatTimer: number | null = null;
  private connectPromise: Promise<void> | null = null;

  get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  connect(): Promise<void> {
    if (this.isConnected) return Promise.resolve();
    if (this.connectPromise) return this.connectPromise;

    this.connectPromise = new Promise<void>((resolve, reject) => {
      const wsUrl = resolveSignalingWsUrl();
      let settled = false;
      const socket = new WebSocket(wsUrl);
      this.ws = socket;

      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.connectPromise = null;
          socket.close();
          reject(
            new Error(
              `Could not reach DropNext signaling server at ${wsUrl}. Make sure the backend server is running.`
            )
          );
        }
      }, 6000);

      socket.onopen = () => {
        window.clearTimeout(timeoutId);
        settled = true;
        this.connectPromise = null;
        this.startHeartbeat();
        resolve();
      };

      socket.onerror = () => {
        if (!settled) {
          window.clearTimeout(timeoutId);
          settled = true;
          this.connectPromise = null;
          reject(
            new Error(
              `WebSocket connection failed (${wsUrl}). Ensure the DropNext backend server is running on port 4000.`
            )
          );
        }
      };

      socket.onclose = () => {
        this.stopHeartbeat();
        if (this.ws === socket) {
          this.ws = null;
        }
        this.emitLocal({
          type: 'peer:disconnected',
          timestamp: new Date().toISOString(),
          payload: { localSocketClosed: true },
        });
      };

      socket.onmessage = (event) => {
        try {
          const envelope = JSON.parse(String(event.data)) as SignalingEnvelope<unknown>;
          this.emitLocal(envelope);
        } catch {
          // Ignore malformed frame
        }
      };
    });

    return this.connectPromise;
  }

  disconnect(): void {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connectPromise = null;
  }

  async send<TPayload>(type: SignalingMessageType, payload: TPayload, sessionId?: string): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Signaling WebSocket is not open.');
    }
    this.ws.send(
      JSON.stringify({
        type,
        sessionId,
        timestamp: new Date().toISOString(),
        payload,
      })
    );
  }

  on(type: SignalingMessageType, listener: SignalingListener): () => void {
    const set = this.listeners.get(type) ?? new Set<SignalingListener>();
    set.add(listener);
    this.listeners.set(type, set);
    return () => {
      set.delete(listener);
    };
  }

  onAny(listener: SignalingListener): () => void {
    this.anyListeners.add(listener);
    return () => {
      this.anyListeners.delete(listener);
    };
  }

  private emitLocal(envelope: SignalingEnvelope<unknown>): void {
    const set = this.listeners.get(envelope.type);
    if (set) {
      for (const listener of set) {
        listener(envelope);
      }
    }
    for (const listener of this.anyListeners) {
      listener(envelope);
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.isConnected) {
        this.ws?.send(
          JSON.stringify({ type: 'ping', timestamp: new Date().toISOString(), payload: {} })
        );
      }
    }, 20_000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
}
