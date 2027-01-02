import { PrismaClient } from "@prisma/client";

function buildServerlessDatasourceUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    const isPooler = url.port === "6543" || url.hostname.includes("pooler");
    if (isPooler && !url.searchParams.has("pgbouncer")) {
      url.searchParams.set("pgbouncer", "true");
    }
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", "2");
    }
    if (!url.searchParams.has("pool_timeout")) {
      url.searchParams.set("pool_timeout", "30");
    }
    if (!url.searchParams.has("connect_timeout")) {
      url.searchParams.set("connect_timeout", "15");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  serverCache?: Map<string, { value: unknown; expiresAt: number }>;
  serverInFlight?: Map<string, Promise<unknown>>;
};

const datasourceUrl = buildServerlessDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasources: { db: { url: datasourceUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

globalForPrisma.prisma = prisma;

const serverCache =
  globalForPrisma.serverCache ?? new Map<string, { value: unknown; expiresAt: number }>();
globalForPrisma.serverCache = serverCache;

const serverInFlight =
  globalForPrisma.serverInFlight ?? new Map<string, Promise<unknown>>();
globalForPrisma.serverInFlight = serverInFlight;

const TRANSIENT_DB_CODES = new Set(["P1001", "P1002", "P1008", "P1017", "P2024"]);

export function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string };
  if (err.code && TRANSIENT_DB_CODES.has(err.code)) return true;
  const msg = String(err.message || "").toLowerCase();
  return (
    msg.includes("can't reach database server") ||
    msg.includes("connection terminated") ||
    msg.includes("server has closed the connection") ||
    msg.includes("timed out fetching a new connection") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("connection reset")
  );
}

/**
 * Retries transient Prisma/PgBouncer connection failures (e.g. cold database wake or brief pool contention).
 */
export async function withDbRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === retries || !isTransientDbError(error)) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 180 * (attempt + 1)));
    }
  }
  throw lastError;
}

/**
 * Per-isolate TTL + singleflight read cache for shared non-sensitive public reads.
 */
export async function cachedServerRead<T>(
  key: string,
  ttlMs: number,
  fn: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const hit = serverCache.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const pending = serverInFlight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const task = fn()
    .then((value) => {
      serverCache.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      serverInFlight.delete(key);
    });

  serverInFlight.set(key, task);
  return task;
}

export function invalidateServerCache(prefix?: string): void {
  if (!prefix) {
    serverCache.clear();
    return;
  }
  for (const key of Array.from(serverCache.keys())) {
    if (key.startsWith(prefix)) {
      serverCache.delete(key);
    }
  }
}
