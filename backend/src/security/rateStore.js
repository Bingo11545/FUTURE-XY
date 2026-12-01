/**
 * A tiny in-process counter store used for progressive delays and short
 * penalties. It is deliberately memory-only: it is a nuisance layer, not the
 * authoritative limit (express-rate-limit enforces that).
 */
class MemoryStore {
  constructor() {
    this.buckets = new Map();
  }

  prune(now = Date.now()) {
    if (this.buckets.size < 5000) return;
    for (const [key, entry] of this.buckets) {
      if (entry.resetAt <= now) this.buckets.delete(key);
    }
  }

  /** Increments a counter and returns the new value plus the reset time. */
  hit(key, windowMs) {
    const now = Date.now();
    this.prune(now);

    const current = this.buckets.get(key);
    if (!current || current.resetAt <= now) {
      const fresh = { count: 1, resetAt: now + windowMs };
      this.buckets.set(key, fresh);
      return { count: 1, resetAt: fresh.resetAt };
    }

    current.count += 1;
    return { count: current.count, resetAt: current.resetAt };
  }

  get(key) {
    const entry = this.buckets.get(key);
    if (!entry || entry.resetAt <= Date.now()) return 0;
    return entry.count;
  }

  reset(key) {
    this.buckets.delete(key);
  }
}

export const redisLike = new MemoryStore();

/** Adds a penalty flag for an address for the given window. */
export function penalize(ip, windowMs = 60_000) {
  return redisLike.hit(`penalty:${ip}`, windowMs);
}

export function penaltyLevel(ip) {
  return redisLike.get(`penalty:${ip}`);
}

/** Delay applied to a request from an address that is misbehaving. */
export function delayFor(ip, enabled) {
  if (!enabled) return 0;
  const level = penaltyLevel(ip);
  if (!level) return 0;
  return Math.min(1500, 150 + level * 150);
}
