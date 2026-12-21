import dotenv from 'dotenv';

if (process.env.NODE_ENV !== 'test') {
  if (process.env.NODE_ENV !== 'production') dotenv.config({ path: '.env.local' });
  dotenv.config();
}

const rawJwtSecret = process.env.JWT_SECRET || '';
if (
  process.env.NODE_ENV === 'production' &&
  (!rawJwtSecret || rawJwtSecret === 'supersecretkeychangeinproduction' || rawJwtSecret.length < 32)
) {
  throw new Error('FATAL: JWT_SECRET must be set to a strong secret (at least 32 characters) in production.');
}

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  directUrl: process.env.DIRECT_URL || '',
  isProduction: process.env.NODE_ENV === 'production',
  jwtSecret: rawJwtSecret || 'dev-only-jwt-secret-not-for-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  payoutsEnabled: process.env.PAYOUTS_ENABLED === 'true',
  // Where Stripe sends customers back to. Never taken from the request, so it
  // cannot be used as an open redirect.
  frontendUrl: (
    process.env.FRONTEND_URL ||
    (process.env.NODE_ENV === 'production' ? 'https://ilovesurprises.com' : 'http://localhost:5173')
  ).replace(/\/+$/, ''),
  resendApiKey: process.env.RESEND_API_KEY || '',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || process.env.SMTP_FROM || 'support@bathbombs.com',
  },
  adminNotificationEmail: process.env.ADMIN_NOTIFICATION_EMAIL || process.env.ADMIN_EMAIL || 'ilovesurprisesdotcom@gmail.com',
  youtube: {
    apiKey: process.env.YOUTUBE_API_KEY || '',
    channelId: process.env.YOUTUBE_CHANNEL_ID || '',
  },
};

