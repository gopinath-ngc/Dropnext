import crypto from 'node:crypto';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IceServerConfig } from '../../../shared/types/transfer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export interface AppConfig {
  port: number;
  nodeEnv: string;
  corsAllowedOrigins: string[];
  maxSessionTtlSeconds: number;
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  stunServers: string[];
  turnUrl: string | null;
  turnSharedSecret: string | null;
  turnRealm: string;
}

function parseOrigins(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseStunServers(raw: string | undefined): string[] {
  if (!raw || !raw.trim()) {
    return ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'];
  }
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export const appConfig: AppConfig = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  corsAllowedOrigins: parseOrigins(process.env.CORS_ALLOWED_ORIGINS),
  maxSessionTtlSeconds: Math.min(86400, Math.max(60, Number(process.env.MAX_SESSION_TTL_SECONDS ?? 86400))),
  rateLimitWindowMs: Math.max(1000, Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000)),
  rateLimitMaxRequests: Math.max(10, Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 120)),
  stunServers: parseStunServers(process.env.VITE_STUN_SERVERS ?? process.env.STUN_SERVERS),
  turnUrl: process.env.VITE_TURN_URL?.trim() || process.env.TURN_URL?.trim() || null,
  turnSharedSecret: process.env.TURN_SHARED_SECRET?.trim() || null,
  turnRealm: process.env.TURN_REALM?.trim() || 'dropnext.local',
};

/**
 * Generates short-lived HMAC-SHA1 TURN REST credentials (coturn use-auth-secret)
 * so long-lived TURN secrets are never exposed in client source code.
 */
export function buildIceServersForSession(sessionId: string): IceServerConfig[] {
  const servers: IceServerConfig[] = [
    {
      urls: appConfig.stunServers,
    },
  ];

  if (appConfig.turnUrl && appConfig.turnSharedSecret) {
    const expiryTimestamp = Math.floor(Date.now() / 1000) + 3600;
    const username = `${expiryTimestamp}:${sessionId.slice(0, 12)}`;
    const credential = crypto
      .createHmac('sha1', appConfig.turnSharedSecret)
      .update(username)
      .digest('base64');

    servers.push({
      urls: appConfig.turnUrl,
      username,
      credential,
    });
  } else if (appConfig.turnUrl) {
    servers.push({ urls: appConfig.turnUrl });
  }

  return servers;
}
