import { createHmac } from "node:crypto";
import { DatabaseService } from "../../../common/database/database.service";
import { Injectable, Logger, Optional, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  resetTime: number; // Unix timestamp in ms when the window resets
}

export interface RateLimitRecord {
  count: number;
  resetTime: number;
}

@Injectable()
export class RateLimiterService {
  private readonly logger = new Logger(RateLimiterService.name);
  private readonly records = new Map<string, RateLimitRecord>();

  constructor(
    private readonly configService: ConfigService,
    @Optional() private readonly db?: DatabaseService,
  ) {}

  /**
   * Check whether the request under the specified key is within rate limits.
   * Increments hit counter if allowed.
   */
  async checkLimit(key: string, customLimit?: number, customTtlMs?: number): Promise<RateLimitResult> {
    const defaultLimit = Number(
      this.configService.get<number>("AUTH_RATE_LIMIT_MAX_REQUESTS") ?? 5,
    );
    const defaultTtlMs = Number(
      this.configService.get<number>("AUTH_RATE_LIMIT_TTL_MS") ?? 60000,
    );

    const limit = customLimit !== undefined && customLimit > 0 ? customLimit : defaultLimit;
    const ttlMs = customTtlMs !== undefined && customTtlMs > 0 ? customTtlMs : defaultTtlMs;

    if (this.db) {
      const secret = this.configService.getOrThrow<string>("JWT_SECRET");
      const digest = createHmac("sha256", secret).update("auth-window:" + key).digest("hex");
      try {
        const result = await this.db.query(
          `WITH expired AS (
             DELETE FROM auth_rate_windows WHERE digest IN (
               SELECT digest FROM auth_rate_windows WHERE expires_at <= now() AND digest <> $1
               ORDER BY expires_at LIMIT 32 FOR UPDATE SKIP LOCKED
             )
           )
           INSERT INTO auth_rate_windows AS w (digest, hits, expires_at)
           VALUES ($1, 1, now() + $2::int * interval '1 millisecond')
           ON CONFLICT (digest) DO UPDATE SET
             hits = CASE WHEN w.expires_at <= now() THEN 1 ELSE w.hits + 1 END,
             expires_at = CASE WHEN w.expires_at <= now() THEN excluded.expires_at ELSE w.expires_at END
           RETURNING hits, expires_at`,
          [digest, ttlMs],
        );
        const row = result.rows[0];
        const hits = Number(row.hits);
        return { allowed: hits <= limit, count: Math.min(limit, hits), limit,
          remaining: Math.max(0, limit - hits), resetTime: row.expires_at.getTime() };
      } catch {
        this.logger.error("Authentication window store unavailable");
        throw new ServiceUnavailableException("Authentication temporarily unavailable");
      }
    }
    // Only standalone tests construct this service without DatabaseModule.
    const now = Date.now();
    const existing = this.records.get(key);

    // If no existing record or current window has expired, start a new window
    if (!existing || now >= existing.resetTime) {
      const resetTime = now + ttlMs;
      const newRecord: RateLimitRecord = {
        count: 1,
        resetTime,
      };
      this.records.set(key, newRecord);

      return {
        allowed: true,
        count: 1,
        limit,
        remaining: Math.max(0, limit - 1),
        resetTime,
      };
    }

    // Window is currently active
    if (existing.count < limit) {
      existing.count += 1;
      return {
        allowed: true,
        count: existing.count,
        limit,
        remaining: Math.max(0, limit - existing.count),
        resetTime: existing.resetTime,
      };
    }

    // Limit exceeded

    return {
      allowed: false,
      count: existing.count,
      limit,
      remaining: 0,
      resetTime: existing.resetTime,
    };
  }

  /**
   * Resets rate limiting state for a specific key, or all keys if omitted.
   * Useful for testing and administrative resets.
   */
  reset(key?: string): void {
    if (key) {
      this.records.delete(key);
    } else {
      this.records.clear();
    }
  }

  /**
   * Inspect current record for a key (if valid and unexpired).
   */
  getRecord(key: string): RateLimitRecord | undefined {
    const record = this.records.get(key);
    if (!record) return undefined;
    if (Date.now() >= record.resetTime) {
      this.records.delete(key);
      return undefined;
    }
    return record;
  }
}
