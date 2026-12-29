import cors from 'cors';
import express from 'express';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { httpLoggerOptions } from './config/http-logger.js';
import { logger } from './config/logger.js';
import { DisallowedOriginError } from './errors/disallowed-origin-error.js';
import { errorMiddleware, notFoundHandler } from './middleware/error.middleware.js';
import { maintenanceMiddleware } from './middleware/maintenance.middleware.js';
import { rateLimitMiddleware } from './middleware/rate-limit.middleware.js';
import { requestIdMiddleware } from './middleware/request-id.middleware.js';
import { securityHeadersMiddleware } from './middleware/security-headers.middleware.js';
import { apiRouter } from './routes/index.js';

export function createApp() {
  const app = express();
  const allowedOrigins = new Set([env.FRONTEND_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173']);

  app.disable('x-powered-by');
  // Render에는 X-Forwarded-For가 "방문자, Cloudflare"로 도착하고, 연결 자체는 Render 프록시에서 온다.
  // 뒤의 둘을 믿어야 방문자 주소가 나온다. 방문자가 지어낸 값은 그보다 앞에 붙어 쓰이지 않는다.
  app.set('trust proxy', env.NODE_ENV === 'production' ? 2 : false);

  app.use(requestIdMiddleware);
  app.use(securityHeadersMiddleware);
  app.use(pinoHttp(httpLoggerOptions(logger)));
  app.use(
    cors({
      origin(origin, callback) {
        // 브라우저가 아닌 health check 등 origin 없는 요청도 허용한다.
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(new DisallowedOriginError());
      },
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/v1', rateLimitMiddleware, maintenanceMiddleware, apiRouter);

  app.use(notFoundHandler);
  app.use(errorMiddleware);

  return app;
}
