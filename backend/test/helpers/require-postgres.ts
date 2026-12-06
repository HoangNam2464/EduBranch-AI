import { Pool } from "pg";

export function isDbTestSkipAllowed(): boolean {
  return process.env.ALLOW_SKIP_DB_TESTS === "true";
}

/**
 * Verifies that a real PostgreSQL instance is reachable before running an integration suite.
 *
 * Fail-closed by default (BE-A05): throws immediately when PostgreSQL cannot be reached so CI
 * and local integration runs never pass silently with 0 executed database assertions.
 * Explicit opt-in skip is permitted ONLY when `ALLOW_SKIP_DB_TESTS=true`.
 */
export async function verifyPostgresOrFailClosed(
  pool: Pool,
  suiteName: string,
  targetLabel = `${process.env.POSTGRES_HOST || "localhost"}:${process.env.POSTGRES_PORT || 5432}`,
): Promise<boolean> {
  try {
    const res = await pool.query("SELECT version()");
    if (res.rows[0]?.version) {
      return true;
    }
    return true;
  } catch (err: any) {
    const reason = err?.message ?? String(err);
    if (isDbTestSkipAllowed()) {
      // eslint-disable-next-line no-console
      console.warn(
        `[${suiteName}] PostgreSQL unavailable at ${targetLabel} (${reason}). Skipping because ALLOW_SKIP_DB_TESTS=true.`,
      );
      return false;
    }
    try {
      await pool.end();
    } catch {
      // ignore pool shutdown errors on failed handshake
    }
    throw new Error(
      `[${suiteName}] Fail-closed PostgreSQL check failed at ${targetLabel}: ${reason}. ` +
        `Start PostgreSQL 16 (pgvector) or set ALLOW_SKIP_DB_TESTS=true only when explicitly authorized.`,
    );
  }
}
