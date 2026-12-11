import http from 'node:http';
import express from 'express';
import { appConfig } from './config/env.js';
import { apiRateLimiter, corsMiddleware, securityHeaders } from './middleware/security.js';
import { SessionManager } from './sessions/sessionManager.js';
import { attachSignalingServer } from './signaling/wsServer.js';
import { log } from './utils/logger.js';

export function createDropNextServer() {
  const app = express();
  const sessionManager = new SessionManager();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(corsMiddleware);
  app.use(apiRateLimiter);
  app.use(express.json({ limit: '64kb' }));

  app.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'dropnext-signaling',
      version: '0.2.0',
      health: '/api/health',
      wsPath: '/ws',
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'dropnext-signaling',
      version: '0.2.0',
      activeSessions: sessionManager.getActiveSessionCount(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/privacy', (_req, res) => {
    res.json({
      storesFiles: false,
      processesInMemoryOnly: true,
      metadataProcessed: [
        'Temporary session UUID and pairing code mapping',
        'Session expiration timestamp',
        'File names, byte sizes, and MIME descriptors (no file contents)',
        'WebRTC SDP offer/answer and ICE candidates for peer handshake',
      ],
    });
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    log('error', 'Unhandled HTTP error', { error: err.message });
    res.status(400).json({
      error: 'BAD_REQUEST',
      message: err.message,
    });
  });

  const httpServer = http.createServer(app);
  const { wss, sweepTimer } = attachSignalingServer(httpServer, sessionManager);

  return { app, httpServer, wss, sweepTimer, sessionManager };
}

const isMainEntry =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() ?? '');

if (isMainEntry) {
  const { httpServer } = createDropNextServer();
  httpServer.listen(appConfig.port, '0.0.0.0', () => {
    log('info', 'DropNext signaling server listening', {
      port: appConfig.port,
      wsPath: '/ws',
      nodeEnv: appConfig.nodeEnv,
      turnConfigured: Boolean(appConfig.turnUrl),
    });
  });
}
