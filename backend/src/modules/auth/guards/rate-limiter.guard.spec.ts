import { ExecutionContext, HttpException, HttpStatus } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RateLimiterGuard } from "./rate-limiter.guard";
import { RateLimiterService } from "../rate-limiter/rate-limiter.service";
import { RATE_LIMIT_KEY } from "../decorators/rate-limit.decorator";

describe("RateLimiterGuard (EBA-106 AC 4, 5)", () => {
  let guard: RateLimiterGuard;
  let reflector: Reflector;
  let rateLimiterService: RateLimiterService;

  beforeEach(() => {
    reflector = new Reflector();
    rateLimiterService = new RateLimiterService({
      get: jest.fn((key: string) => {
        if (key === "AUTH_RATE_LIMIT_MAX_REQUESTS") return 3;
        if (key === "AUTH_RATE_LIMIT_TTL_MS") return 60000;
        return undefined;
      }),
    } as any);

    guard = new RateLimiterGuard(rateLimiterService, reflector);
  });

  const createMockContext = (ip = "127.0.0.1", path = "/api/v1/auth/login") => {
    const headers: Record<string, string> = {};
    const setHeaderMock = jest.fn((k: string, v: string) => {
      headers[k] = v;
    });

    const mockRequest = {
      ip,
      path,
      headers: {},
      socket: { remoteAddress: ip },
    };

    const mockResponse = {
      setHeader: setHeaderMock,
    };

    const mockHandler = () => {};
    const mockClass = class {};

    const context = {
      getHandler: jest.fn().mockReturnValue(mockHandler),
      getClass: jest.fn().mockReturnValue(mockClass),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(mockRequest),
        getResponse: jest.fn().mockReturnValue(mockResponse),
      }),
    } as unknown as ExecutionContext;

    return { context, setHeaderMock, headers };
  };

  it("should be defined", async () => {
    expect(guard).toBeDefined();
  });

  it("should allow valid requests under limit and set standard rate limit response headers", async () => {
    const { context, setHeaderMock } = createMockContext("192.168.1.100");

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(setHeaderMock).toHaveBeenCalledWith("X-RateLimit-Limit", "3");
    expect(setHeaderMock).toHaveBeenCalledWith("X-RateLimit-Remaining", "2");
    expect(setHeaderMock).toHaveBeenCalledWith("X-RateLimit-Reset", expect.any(String));
  });

  it("should throw HTTP 429 Too Many Requests when rate limit is exceeded", async () => {
    const ip = "10.0.0.5";

    // Consume first 3 allowed requests
    await guard.canActivate(createMockContext(ip).context);
    await guard.canActivate(createMockContext(ip).context);
    await guard.canActivate(createMockContext(ip).context);

    // 4th request must throw HttpException with 429 status code
    const fourthContext = createMockContext(ip).context;

    try {
      await guard.canActivate(fourthContext);
      fail("Should have thrown HTTP 429 HttpException");
    } catch (err: any) {
      expect(err).toBeInstanceOf(HttpException);
      expect(err.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(err.getResponse()).toEqual({
        statusCode: 429,
        message: "Too many requests. Please try again later.",
        error: "Too Many Requests",
      });
    }
  });

  it("should honor custom @RateLimit options provided via Reflector", async () => {
    const { context } = createMockContext("172.16.0.1", "/custom-route");

    // Mock custom @RateLimit({ limit: 1, ttlMs: 5000 })
    jest.spyOn(reflector, "getAllAndOverride").mockImplementation((key) => {
      if (key === RATE_LIMIT_KEY) {
        return { limit: 1, ttlMs: 5000 };
      }
      return undefined;
    });

    // 1st request succeeds
    expect(await guard.canActivate(context)).toBe(true);

    // 2nd request immediately blocked due to limit = 1
    await expect(guard.canActivate(context)).rejects.toThrow(HttpException);
  });

  it("should allow requests again after window is reset", async () => {
    let fakeNow = 2000000;
    jest.spyOn(Date, "now").mockImplementation(() => fakeNow);

    const ip = "192.168.1.50";

    // Exhaust limit (3 requests)
    await guard.canActivate(createMockContext(ip).context);
    await guard.canActivate(createMockContext(ip).context);
    await guard.canActivate(createMockContext(ip).context);

    await expect(guard.canActivate(createMockContext(ip).context)).rejects.toThrow(HttpException);

    // Advance time past 60s window
    fakeNow += 60001;

    // Fresh request should be permitted
    const resAfterReset = await guard.canActivate(createMockContext(ip).context);
    expect(resAfterReset).toBe(true);
  });

  describe("X-Forwarded-For spoofing defense & per-account tracking (BE-A06)", () => {
    const prevTrustProxy = process.env.TRUST_PROXY;

    afterEach(() => {
      if (prevTrustProxy === undefined) {
        delete process.env.TRUST_PROXY;
      } else {
        process.env.TRUST_PROXY = prevTrustProxy;
      }
    });

    const createHeaderContext = (opts: {
      socketIp: string;
      reqIp?: string;
      xff?: string;
      email?: string;
      path?: string;
    }) => {
      const mockRequest = {
        ip: opts.reqIp ?? opts.socketIp,
        path: opts.path ?? "/api/v1/auth/login",
        headers: opts.xff ? { "x-forwarded-for": opts.xff } : {},
        socket: { remoteAddress: opts.socketIp },
        body: opts.email !== undefined ? { email: opts.email, password: "wrong" } : {},
      };
      const mockResponse = { setHeader: jest.fn() };
      return {
        getHandler: jest.fn().mockReturnValue(() => {}),
        getClass: jest.fn().mockReturnValue(class {}),
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue(mockRequest),
          getResponse: jest.fn().mockReturnValue(mockResponse),
        }),
      } as unknown as ExecutionContext;
    };

    it("ignores spoofed rotating X-Forwarded-For headers when TRUST_PROXY is not enabled (Probe P15)", async () => {
      delete process.env.TRUST_PROXY;
      const realSocketIp = "203.0.113.10";

      expect(await guard.canActivate(createHeaderContext({ socketIp: realSocketIp, xff: "1.1.1.1" }))).toBe(true);
      expect(await guard.canActivate(createHeaderContext({ socketIp: realSocketIp, xff: "2.2.2.2" }))).toBe(true);
      expect(await guard.canActivate(createHeaderContext({ socketIp: realSocketIp, xff: "3.3.3.3" }))).toBe(true);

      // 4th attempt from same socket with yet another spoofed X-Forwarded-For MUST still be blocked with 429
      await expect(guard.canActivate(createHeaderContext({ socketIp: realSocketIp, xff: "4.4.4.4" }))).rejects.toThrow(
        HttpException,
      );
    });

    it("enforces per-account email rate limit even across distinct source IPs", async () => {
      delete process.env.TRUST_PROXY;
      expect(await guard.canActivate(createHeaderContext({ socketIp: "198.51.100.1", email: "Victim@Uni.edu.vn " }))).toBe(
        true,
      );
      expect(await guard.canActivate(createHeaderContext({ socketIp: "198.51.100.2", email: "victim@uni.edu.vn" }))).toBe(
        true,
      );
      expect(await guard.canActivate(createHeaderContext({ socketIp: "198.51.100.3", email: "VICTIM@UNI.EDU.VN" }))).toBe(
        true,
      );

      await expect(
        guard.canActivate(createHeaderContext({ socketIp: "198.51.100.4", email: "victim@uni.edu.vn" })),
      ).rejects.toThrow(HttpException);
    });

    it("ignores raw X-Forwarded-For headers when Express req.ip already resolved the client IP (F-02)", async () => {
      process.env.TRUST_PROXY = "true";
      const realClientIp = "203.0.113.50";
      const proxySocketIp = "172.25.0.7";

      expect(
        await guard.canActivate(createHeaderContext({ socketIp: proxySocketIp, reqIp: realClientIp, xff: "1.1.1.1" })),
      ).toBe(true);
      expect(
        await guard.canActivate(createHeaderContext({ socketIp: proxySocketIp, reqIp: realClientIp, xff: "2.2.2.2" })),
      ).toBe(true);
      expect(
        await guard.canActivate(createHeaderContext({ socketIp: proxySocketIp, reqIp: realClientIp, xff: "3.3.3.3" })),
      ).toBe(true);

      // Rotating XFF MUST NOT bypass rate limit when req.ip resolves to the same client
      await expect(
        guard.canActivate(createHeaderContext({ socketIp: proxySocketIp, reqIp: realClientIp, xff: "4.4.4.4" })),
      ).rejects.toThrow(HttpException);
    });
  });

  describe("configureTrustProxy + RateLimiterGuard Express integration (F-02)", () => {
    const prevTrustProxy = process.env.TRUST_PROXY;
    const prevTrustedHost = process.env.TRUSTED_PROXY_HOST;
    const prevTrustedIps = process.env.TRUSTED_PROXY_IPS;

    afterEach(() => {
      for (const [k, v] of [
        ["TRUST_PROXY", prevTrustProxy],
        ["TRUSTED_PROXY_HOST", prevTrustedHost],
        ["TRUSTED_PROXY_IPS", prevTrustedIps],
      ] as const) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });

    it("resolves rightmost client IP behind a trusted proxy without blocking distinct users or allowing XFF spoofing", async () => {
      const express = require("express");
      const request = require("supertest");
      const { configureTrustProxy } = require("../../../common/config/trusted-proxy");

      process.env.TRUST_PROXY = "true";
      delete process.env.TRUSTED_PROXY_HOST;
      process.env.TRUSTED_PROXY_IPS = "127.0.0.1,::ffff:127.0.0.1,::1";

      const app = express();
      configureTrustProxy(app);
      const httpRateLimiter = new RateLimiterService({
        get: (key: string) => (key === "AUTH_RATE_LIMIT_MAX_REQUESTS" ? 3 : key === "AUTH_RATE_LIMIT_TTL_MS" ? 60000 : undefined),
      } as any);
      const httpGuard = new RateLimiterGuard(httpRateLimiter, reflector);

      app.post("/api/v1/auth/login", async (req: any, res: any) => {
        try {
          const ctx = {
            getHandler: () => () => {},
            getClass: () => class {},
            switchToHttp: () => ({
              getRequest: () => req,
              getResponse: () => res,
            }),
          } as unknown as ExecutionContext;
          await httpGuard.canActivate(ctx);
          res.status(200).json({ ok: true, ip: req.ip });
        } catch (err: any) {
          res.status(err.getStatus?.() ?? 429).json({ ok: false });
        }
      });

      // Proxy appends real client IP 203.0.113.10 after client-spoofed prefix
      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "1.1.1.1, 203.0.113.10").expect(200);
      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "2.2.2.2, 203.0.113.10").expect(200);
      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "3.3.3.3, 203.0.113.10").expect(200);
      // Attacker 203.0.113.10 rotating spoofed left prefix is STILL blocked on attempt #4
      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "4.4.4.4, 203.0.113.10").expect(429);

      // Distinct valid user behind the SAME trusted proxy is NOT locked out
      const other = await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "198.51.100.77").expect(200);
      expect(other.body.ip).toBe("198.51.100.77");
    });

    it("rejects X-Forwarded-For from untrusted direct peers (e.g. direct :8080 calls bypassing Nginx)", async () => {
      const express = require("express");
      const request = require("supertest");
      const { configureTrustProxy } = require("../../../common/config/trusted-proxy");

      process.env.TRUST_PROXY = "true";
      delete process.env.TRUSTED_PROXY_HOST;
      process.env.TRUSTED_PROXY_IPS = "10.250.0.2";

      const app = express();
      configureTrustProxy(app);
      const httpRateLimiter = new RateLimiterService({
        get: (key: string) => (key === "AUTH_RATE_LIMIT_MAX_REQUESTS" ? 3 : key === "AUTH_RATE_LIMIT_TTL_MS" ? 60000 : undefined),
      } as any);
      const httpGuard = new RateLimiterGuard(httpRateLimiter, reflector);

      app.post("/api/v1/auth/login", async (req: any, res: any) => {
        try {
          const ctx = {
            getHandler: () => () => {},
            getClass: () => class {},
            switchToHttp: () => ({
              getRequest: () => req,
              getResponse: () => res,
            }),
          } as unknown as ExecutionContext;
          await httpGuard.canActivate(ctx);
          res.status(200).json({ ok: true, ip: req.ip });
        } catch (err: any) {
          res.status(err.getStatus?.() ?? 429).json({ ok: false });
        }
      });

      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "1.1.1.1").expect(200);
      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "2.2.2.2").expect(200);
      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "3.3.3.3").expect(200);
      await request(app).post("/api/v1/auth/login").set("X-Forwarded-For", "4.4.4.4").expect(429);
    });
  });
});
