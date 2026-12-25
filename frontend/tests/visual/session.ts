import type { Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ScreenRole } from "./screens";

const API_URL = process.env.VISUAL_API_URL ?? "http://localhost:8080/api/v1";

export async function backendReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

export function credentialsFor(role: Exclude<ScreenRole, null>): { email: string; password: string } | null {
  const email = role === "ADMIN" ? "admin" : process.env[`VISUAL_${role}_EMAIL`];
  const password = process.env[`VISUAL_${role}_PASSWORD`];
  return email && password ? { email, password } : null;
}

export const SESSIONS_FILE = join(dirname(fileURLToPath(import.meta.url)), "../../test-results/visual/.sessions.json");

export async function signIn(role: Exclude<ScreenRole, null>): Promise<string> {
  const creds = credentialsFor(role);
  if (!creds) throw new Error(`Missing VISUAL_${role}_EMAIL / VISUAL_${role}_PASSWORD`);
  let res: Response;
  for (let attempt = 0; ; attempt++) {
    res = await fetch(`${API_URL}/auth/${role === "ADMIN" ? "admin/login" : "login"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(role === "ADMIN" ? { username: "admin", password: creds.password } : creds),
    });
    if (res.status !== 429 || attempt >= 6) break;
    const wait = Number(res.headers.get("retry-after")) || 15;
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
  if (!res.ok) throw new Error(`Login as ${role} failed: HTTP ${res.status}`);
  const body = (await res.json()) as { data: { accessToken: string; user: unknown } };
  return JSON.stringify({
    state: { accessToken: body.data.accessToken, refreshToken: null, user: body.data.user, isAuthenticated: true },
    version: 0,
  });
}

export async function prepareSession(page: Page, role: ScreenRole, opts: { collapsed?: boolean } = {}): Promise<void> {
  let auth: string | null = null;
  if (role) {
    const sessions = existsSync(SESSIONS_FILE) ? (JSON.parse(readFileSync(SESSIONS_FILE, "utf8")) as Record<string, string>) : {};
    auth = sessions[role] ?? null;
    if (!auth) throw new Error(`No session for ${role}: global setup could not sign in`);
  }
  await page.addInitScript(
    ([authJson, collapsed]) => {
      try {
        if (authJson) localStorage.setItem("edubranch-auth", authJson);
        else localStorage.removeItem("edubranch-auth");
        localStorage.setItem("edubranch-lang", "vi");
        localStorage.setItem("edubranch-hide-dev-tools", "1");
        sessionStorage.setItem("edubranch-sidebar-collapsed", collapsed ? "1" : "0");
      } catch {
      }
    },
    [auth, Boolean(opts.collapsed)] as const,
  );
}

export async function resolveRoute(route: string, role: ScreenRole): Promise<string> {
  const placeholders = [...route.matchAll(/\{(\w+):([^}]+)\}/g)];
  if (placeholders.length === 0) return route;
  if (!role) throw new Error(`Route ${route} has placeholders but no role to resolve them with`);
  const sessions = existsSync(SESSIONS_FILE) ? (JSON.parse(readFileSync(SESSIONS_FILE, "utf8")) as Record<string, string>) : {};
  const token = sessions[role] ? (JSON.parse(sessions[role]) as { state: { accessToken: string } }).state.accessToken : null;
  if (!token) throw new Error(`No session for ${role} to resolve ${route}`);

  async function get<T>(path: string): Promise<T> {
    const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`GET ${path} failed: HTTP ${res.status}`);
    return ((await res.json()) as { data: T }).data;
  }
  async function courseId(code: string): Promise<string> {
    const courses = await get<Array<{ id: string; course_code?: string; courseCode?: string }>>("/courses");
    const course = courses.find((c) => (c.course_code ?? c.courseCode) === code);
    if (!course) throw new Error(`Fixture course ${code} not found (run tests/visual/seed-local.mjs)`);
    return course.id;
  }

  let resolved = route;
  for (const [token_, kind, value] of placeholders) {
    let id: string;
    if (kind === "course") {
      id = await courseId(value);
    } else if (kind === "material") {
      const [code, ...rest] = value.split("/");
      const file = rest.join("/");
      const materials = await get<Array<{ id: string; original_filename?: string; originalFilename?: string }>>(`/courses/${await courseId(code)}/materials`);
      const material = materials.find((m) => (m.original_filename ?? m.originalFilename) === file);
      if (!material) throw new Error(`Fixture material ${value} not found (run tests/visual/seed-local.mjs)`);
      id = material.id;
    } else if ((kind === "reviewSubmission" && value === "pending") || (kind === "branchingCase" && value === "inspector")) {
      const fixtureKey = kind === "reviewSubmission" ? "VISUAL_PENDING_REVIEW_SUBMISSION_ID" : "VISUAL_BRANCHING_CASE_ID";
      const fixtureId = process.env[fixtureKey];
      if (!fixtureId || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(fixtureId)) {
        throw new Error(`Set ${fixtureKey} to a local QA UUID visible to the visual Lecturer.`);
      }
      id = fixtureId;
    } else {
      throw new Error(`Unknown route placeholder ${token_}`);
    }
    resolved = resolved.replace(token_, encodeURIComponent(id));
  }
  return resolved;
}
