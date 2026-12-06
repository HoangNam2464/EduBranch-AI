import * as dns from "dns";

function normalizeIp(ip: string | undefined | null): string {
  if (!ip) return "";
  const trimmed = ip.trim();
  return trimmed.startsWith("::ffff:") ? trimmed.slice(7) : trimmed;
}

/**
 * Resolves trusted proxy peer IPs for Express `trust proxy` configuration (`BE-A06` / `F-02`).
 * - When `TRUST_PROXY !== "true"`: `trust proxy` remains disabled; all forwarding headers are ignored.
 * - When `TRUST_PROXY === "true"` and `TRUSTED_PROXY_HOST` / `TRUSTED_PROXY_IPS` are configured:
 *   only immediate peer connections (`hopIndex === 0`) matching a resolved trusted proxy IP may
 *   contribute one X-Forwarded-For hop; direct callers hitting Backend port `:8080` cannot spoof headers.
 * - When `TRUST_PROXY === "true"` without host/IP filter: uses single-hop trust (`1`, rightmost hop).
 */
export class TrustedProxyResolver {
  private readonly host: string;
  private readonly staticIps: Set<string>;
  private readonly resolvedIps = new Set<string>();
  private refreshTimer?: NodeJS.Timeout;
  private refreshing = false;

  constructor(
    host = process.env.TRUSTED_PROXY_HOST ?? "",
    staticIpsRaw = process.env.TRUSTED_PROXY_IPS ?? "",
  ) {
    this.host = host.trim();
    this.staticIps = new Set(
      staticIpsRaw
        .split(",")
        .map((s) => normalizeIp(s))
        .filter(Boolean),
    );
  }

  hasExplicitProxyFilter(): boolean {
    return this.host.length > 0 || this.staticIps.size > 0;
  }

  async refresh(): Promise<void> {
    if (!this.host || this.refreshing) return;
    this.refreshing = true;
    try {
      const entries = await dns.promises.lookup(this.host, { all: true });
      this.resolvedIps.clear();
      for (const entry of entries) {
        const ip = normalizeIp(entry.address);
        if (ip) this.resolvedIps.add(ip);
      }
    } catch {
      // Proxy container may still be starting; keep prior cache and retry on timer/startup hook.
    } finally {
      this.refreshing = false;
    }
  }

  startBackgroundRefresh(intervalMs = 15000): void {
    if (!this.host || this.refreshTimer) return;
    void this.refresh();
    this.refreshTimer = setInterval(() => {
      void this.refresh();
    }, intervalMs);
    this.refreshTimer.unref();
  }

  stop(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = undefined;
    }
  }

  isTrustedPeer(rawIp: string | undefined | null, hopIndex = 0): boolean {
    if (hopIndex !== 0) return false;
    const ip = normalizeIp(rawIp);
    if (!ip) return false;
    return this.staticIps.has(ip) || this.resolvedIps.has(ip);
  }

  needsInitialLookup(): boolean {
    return this.host.length > 0 && this.resolvedIps.size === 0;
  }
}

export function configureTrustProxy(
  httpInstance: { set?: (key: string, val: unknown) => unknown; use?: (mw: any) => unknown } | null | undefined,
  env: Record<string, string | undefined> = process.env,
): TrustedProxyResolver | null {
  if (!httpInstance || typeof httpInstance.set !== "function" || env.TRUST_PROXY !== "true") {
    return null;
  }

  const resolver = new TrustedProxyResolver(env.TRUSTED_PROXY_HOST ?? "", env.TRUSTED_PROXY_IPS ?? "");
  if (!resolver.hasExplicitProxyFilter()) {
    httpInstance.set("trust proxy", 1);
    return resolver;
  }

  resolver.startBackgroundRefresh();
  if (typeof httpInstance.use === "function") {
    httpInstance.use(async (_req: any, _res: any, next: () => void) => {
      if (resolver.needsInitialLookup()) {
        await resolver.refresh();
      }
      next();
    });
  }
  httpInstance.set("trust proxy", (addr: string, hopIndex: number) => resolver.isTrustedPeer(addr, hopIndex));
  return resolver;
}
