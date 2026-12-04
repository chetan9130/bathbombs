import express, { Application, Request, Response } from 'express';
import { UPLOADS_DIR } from './middlewares/upload.middleware';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { apiRouter } from './routes';
import { healthRouter } from './routes/health.route';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware';
import { paymentController } from './controllers/payment.controller';
import { apiLimiter } from './middlewares/rateLimit.middleware';

export const createApp = (): Application => {
  const app = express();

  // Trust first proxy hop if running behind reverse proxy / load balancer
  app.set('trust proxy', 1);

  app.use(cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl)
      if (!origin) return callback(null, true);
      const allowedOrigins = [
        'https://ilovesurprises.com',
        'https://www.ilovesurprises.com',
        'https://177.7.41.135',
        ...(process.env.NODE_ENV !== 'production'
          ? [
              'http://177.7.41.135',
              'http://localhost:5173',
              'http://localhost:3000',
              'http://localhost:4173',
              'http://127.0.0.1:5173',
              'http://127.0.0.1:3000',
            ]
          : []),
      ];
      const isExactAllowed = allowedOrigins.includes(origin);
      const isLocalDevLoopback =
        process.env.NODE_ENV !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

      if (isExactAllowed || isLocalDevLoopback) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  }));
  // Stripe webhook: must receive the raw body, so it is registered before express.json().
  app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), paymentController.handleWebhook);
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use(cookieParser());

  // Static directory for uploaded images with strict sandbox CSP & nosniff headers
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(UPLOADS_DIR)
  );

  if (process.env.NODE_ENV !== 'production') {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  }

  app.get('/', (_req: Request, res: Response) => {
    res.json({
      name: 'ilovesurprises-backend',
      version: '1.0.0',
      status: 'running',
      endpoints: {
        health: '/health',
        apiDocs: '/api-docs',
        api: {
          auth: '/api/auth',
          users: '/api/users',
          admin: '/api/admin',
          products: '/api/products',
          cart: '/api/cart',
          storefront: '/api/storefront',
          affiliates: '/api/affiliates',
          commission: '/api/commission',
          payments: '/api/payments',
          orders: '/api/orders',
          settings: '/api/admin/settings',
          memberships: '/api/memberships',
          appraisals: '/api/appraisals',
        },
      },
    });

  });

  app.use('/health', healthRouter);
  app.use('/api', apiLimiter, apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export default createApp;
