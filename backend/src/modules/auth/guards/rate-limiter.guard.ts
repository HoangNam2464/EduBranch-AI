import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RateLimiterService } from "../rate-limiter/rate-limiter.service";
import { RATE_LIMIT_KEY, RateLimitOptions } from "../decorators/rate-limit.decorator";

/**
 * RateLimiterGuard — Protects endpoints from excessive request spikes and brute-force attempts.
 * Returns HTTP 429 Too Many Requests when configured threshold is exceeded.
 *
 * Client IP resolution:
 * - Never parses `req.headers["x-forwarded-for"]` directly; relies solely on Express-resolved
 *   `req.ip` (which equals TCP peer address when `TRUST_PROXY !== "true"`, and pops only trusted
 *   reverse-proxy hops via `configureTrustProxy` when `TRUST_PROXY === "true"`).
 * - Tracks both connection IP and normalized account identifier (`body.email`) when present so
 *   rotating proxy headers or distributed IPs cannot brute-force a single target account.
 */
@Injectable()
export class RateLimiterGuard implements CanActivate {
  constructor(
    private readonly rateLimiterService: RateLimiterService,
    private readonly reflector: Reflector,
  ) {}

  private resolveClientIp(req: any): string {
    return req?.ip || req?.socket?.remoteAddress || req?.connection?.remoteAddress || "127.0.0.1";
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const handler = context.getHandler();
    const clazz = context.getClass();
    const targets = [handler, clazz].filter(
      (t): t is Function => typeof t === "function" || (typeof t === "object" && t !== null),
    );

    const options =
      targets.length > 0
        ? this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, targets)
        : undefined;

    const http = context.switchToHttp();
    const req = http.getRequest();
    const res = http.getResponse();

    const clientIp = this.resolveClientIp(req);
    const path = req?.route?.path || req?.path || "endpoint";
    const ipTrackerKey = `ratelimit:ip:${clientIp}:${path}`;

    const ipResult = await this.rateLimiterService.checkLimit(
      ipTrackerKey,
      options?.limit,
      options?.ttlMs,
    );

    let effectiveResult = ipResult;
    const rawEmail = req?.body?.email;
    if (typeof rawEmail === "string" && rawEmail.trim().length > 0) {
      const normalizedEmail = rawEmail.trim().toLowerCase();
      const acctTrackerKey = `ratelimit:acct:${normalizedEmail}:${path}`;
      const acctResult = await this.rateLimiterService.checkLimit(
        acctTrackerKey,
        options?.limit,
        options?.ttlMs,
      );
      if (!acctResult.allowed || (effectiveResult.allowed && acctResult.remaining < effectiveResult.remaining)) {
        effectiveResult = acctResult;
      }
    }

    // Set standard rate limit headers when response object supports setHeader
    if (res && typeof res.setHeader === "function") {
      res.setHeader("X-RateLimit-Limit", effectiveResult.limit.toString());
      res.setHeader("X-RateLimit-Remaining", effectiveResult.remaining.toString());
      res.setHeader("X-RateLimit-Reset", Math.ceil(effectiveResult.resetTime / 1000).toString());
    }

    if (!ipResult.allowed || !effectiveResult.allowed) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: "Too many requests. Please try again later.",
          error: "Too Many Requests",
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
