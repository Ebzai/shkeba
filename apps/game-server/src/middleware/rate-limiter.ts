export interface RateLimitConfig {
  readonly maxRequests: number;
  readonly windowMs: number;
}

export const DEFAULT_RATE_LIMITS: Record<string, RateLimitConfig> = {
  "room:create": { maxRequests: 5, windowMs: 60_000 }, // 5 per minute
  "room:join": { maxRequests: 10, windowMs: 60_000 }, // 10 per minute
  "game:play_card": { maxRequests: 5, windowMs: 1_000 }, // 5 per second
  "chat:send_emote": { maxRequests: 1, windowMs: 3_000 }, // 1 per 3 seconds
};

export class MemoryRateLimiter {
  private readonly history = new Map<string, number[]>();

  public isAllowed(
    key: string,
    action: string,
    config: RateLimitConfig = DEFAULT_RATE_LIMITS[action] || { maxRequests: 20, windowMs: 10_000 }
  ): boolean {
    const compositeKey = `${key}:${action}`;
    const now = Date.now();
    const timestamps = this.history.get(compositeKey) || [];

    // Filter out timestamps outside the sliding window
    const validTimestamps = timestamps.filter((t) => now - t < config.windowMs);

    if (validTimestamps.length >= config.maxRequests) {
      this.history.set(compositeKey, validTimestamps);
      return false;
    }

    validTimestamps.push(now);
    this.history.set(compositeKey, validTimestamps);
    return true;
  }

  public reset(key?: string): void {
    if (key) {
      for (const k of this.history.keys()) {
        if (k.startsWith(`${key}:`)) {
          this.history.delete(k);
        }
      }
    } else {
      this.history.clear();
    }
  }
}
