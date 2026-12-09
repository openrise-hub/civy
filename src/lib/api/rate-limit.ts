export interface RateLimitConfig {
  readonly maxRequests: number;
  readonly windowMs: number;
}

export type RateLimitResult =
  | { allowed: true; remaining: number; resetAt: number }
  | { allowed: false; retryAfterSeconds: number; resetAt: number };

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();
const MAX_BUCKETS = 10_000;

function pruneExpired(now: number, windowMs: number): void {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, entry] of buckets) {
    const active = entry.timestamps.filter((t) => now - t < windowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  now: number = Date.now(),
): RateLimitResult {
  pruneExpired(now, config.windowMs);
  const existing = buckets.get(key);
  const active = existing
    ? existing.timestamps.filter((t) => now - t < config.windowMs)
    : [];

  if (active.length >= config.maxRequests) {
    const oldest = active[0] ?? now;
    const resetAt = oldest + config.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    buckets.set(key, { timestamps: active });
    return { allowed: false, retryAfterSeconds, resetAt };
  }

  active.push(now);
  buckets.set(key, { timestamps: active });

  const oldest = active[0] ?? now;
  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - active.length),
    resetAt: oldest + config.windowMs,
  };
}

export function resetRateLimits(): void {
  buckets.clear();
}
