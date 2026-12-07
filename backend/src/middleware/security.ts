import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import type { IncomingMessage } from 'node:http';
import { appConfig } from '../config/env.js';

export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) {
    // Allow non-browser / direct curl / native desktop clients when explicitly hitting API
    return true;
  }
  if (appConfig.corsAllowedOrigins.includes('*')) {
    return true;
  }
  if (appConfig.corsAllowedOrigins.includes(origin)) {
    return true;
  }
  // In local development, allow LAN/localhost Vite origins across devices on the same Wi-Fi
  if (appConfig.nodeEnv !== 'production') {
    try {
      const parsed = new URL(origin);
      const host = parsed.hostname;
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.startsWith('192.168.') ||
        host.startsWith('10.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export function isWebSocketOriginAllowed(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) {
    return appConfig.nodeEnv !== 'production';
  }
  return isOriginAllowed(origin);
}

export const securityHeaders = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS policy`));
    }
  },
  credentials: false,
});

export const apiRateLimiter = rateLimit({
  windowMs: appConfig.rateLimitWindowMs,
  max: appConfig.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMITED',
    message: 'Too many requests. Please wait a moment and try again.',
  },
});
