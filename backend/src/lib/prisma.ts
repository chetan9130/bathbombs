import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaKeepAliveTimer: ReturnType<typeof setInterval> | undefined;
};

function buildResilientDatabaseUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    // Keep pool size conservative for Supabase Supavisor / PgBouncer to prevent connection resets (OS error 10054)
    if (parsed.hostname.includes('pooler.supabase.com') || parsed.searchParams.get('pgbouncer') === 'true') {
      parsed.searchParams.set('pgbouncer', 'true');
      parsed.searchParams.set('connection_limit', '5');
      parsed.searchParams.set('pool_timeout', '20');
      parsed.searchParams.set('connect_timeout', '15');
    }
    if (!parsed.searchParams.has('keepalives')) {
      parsed.searchParams.set('keepalives', '1');
      parsed.searchParams.set('keepalives_idle', '30');
      parsed.searchParams.set('keepalives_interval', '10');
      parsed.searchParams.set('keepalives_count', '3');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

const resilientDbUrl = buildResilientDatabaseUrl(process.env.DATABASE_URL);

function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    ...(resilientDbUrl ? { datasources: { db: { url: resilientDbUrl } } } : {}),
    log:
      process.env.NODE_ENV === 'development'
        ? [
            { emit: 'event', level: 'error' },
            { emit: 'stdout', level: 'warn' },
          ]
        : [{ emit: 'event', level: 'error' }],
  });

  client.$on('error', (event) => {
    const msg = event?.message || '';
    // Ignore benign idle socket resets (Windows WSAECONNRESET 10054 / Supavisor idle timeout);
    // Prisma automatically reconnects on the next query.
    if (
      msg.includes('10054') ||
      msg.includes('ConnectionReset') ||
      msg.includes('forcibly closed by the remote host') ||
      msg.includes('57P01') ||
      msg.includes('Closed connection')
    ) {
      return;
    }
    console.error('[Prisma Error]:', msg);
  });

  return client;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

if (process.env.NODE_ENV !== 'test' && !globalForPrisma.prismaKeepAliveTimer) {
  globalForPrisma.prismaKeepAliveTimer = setInterval(() => {
    prisma.$queryRaw`SELECT 1`.catch(() => {
      // Silent reconnect if idle connection was dropped
    });
  }, 45_000);
  if (typeof globalForPrisma.prismaKeepAliveTimer.unref === 'function') {
    globalForPrisma.prismaKeepAliveTimer.unref();
  }
}

export default prisma;
