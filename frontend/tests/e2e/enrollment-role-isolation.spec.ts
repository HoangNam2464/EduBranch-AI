import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { ROLE_HOME } from "../../src/routes/paths";

// Real backend only. This file deliberately ignores .env.visual.local/default baseURL.
// Scope: QA-021/022; product authoring/translation approval are separate gates.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(import.meta.url);
type Account = { id: string; email: string };
type Manifest = {
  schemaVersion: number; isolated: boolean; template?: boolean; runId: string;
  apiBaseUrl: string; frontendBaseUrl: string; databaseName: string;
  fixture: { courseId: string; courseCode: string; publishedCaseId: string; draftCaseId: string };
  accounts: Record<"admin" | "lecturer" | "student" | "outsider" | "foreignLecturer", Account>;
};
function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Explicit ${name} required; no fixture or target fallback`);
  return value;
}
function guard(m: Manifest, api: string, db: string, run: string, frontend: string) {
  if (!m || m.schemaVersion !== 1 || m.isolated !== true || m.template ||
      !/^[A-Za-z0-9_-]{6,80}$/.test(run) || m.runId !== run ||
      !/^rcv03_[a-z0-9_]{6,80}$/.test(db) || m.databaseName !== db ||
      !/^http:\/\/(127\.0\.0\.1|localhost):[0-9]+\/api\/v1$/.test(api) || m.apiBaseUrl !== api ||
      !/^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/.test(frontend) || m.frontendBaseUrl !== frontend ||
      m.fixture?.courseCode !== `RCV03-${run}`) throw new Error("Isolated exact-run target manifest mismatch");
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  for (const id of [m.fixture.courseId, m.fixture.publishedCaseId, m.fixture.draftCaseId]) {
    if (!uuid.test(id)) throw new Error("Exact fixture ID missing");
  }
  const ids = new Set<string>();
  for (const role of ["admin", "lecturer", "student", "outsider", "foreignLecturer"] as const) {
    const account = m.accounts[role];
    if (!account || !uuid.test(account.id) || ids.has(account.id) || !/@[A-Za-z0-9.-]*edubranch\.test$/.test(account.email) || /\.demo@/i.test(account.email)) throw new Error("Disposable account manifest mismatch");
    ids.add(account.id);
  }
}
function loadManifest(): Manifest {
  const path = env("QA_MANIFEST_PATH");
  if (!existsSync(path)) throw new Error("Seeded run manifest missing");
  const m = JSON.parse(readFileSync(path, "utf8")) as Manifest;
  guard(m, env("QA_API_BASE_URL"), env("QA_DATABASE_NAME"), env("QA_RUN_ID"), env("QA_FRONTEND_BASE_URL"));
  return m;
}
async function withDb<T>(m: Manifest, fn: (client: any) => Promise<T>): Promise<T> {
  const { Client } = require(join(root, "backend/node_modules/pg"));
  const client = new Client({ host: env("QA_DB_HOST"), port: Number(env("QA_DB_PORT")), user: env("QA_DB_USER"), password: env("QA_DB_PASSWORD"), database: m.databaseName });
  try {
    await client.connect();
    const d = await client.query("SELECT current_database() name");
    expect(d.rows[0].name).toBe(m.databaseName);
    const c = await client.query("SELECT id,course_code FROM courses WHERE id=$1", [m.fixture.courseId]);
    expect(c.rows).toHaveLength(1); expect(c.rows[0].course_code).toBe(m.fixture.courseCode);
    return await fn(client);
  } finally { await client.end(); }
}
async function call(request: APIRequestContext, m: Manifest, token: string, method: string, path: string, data?: unknown, status = 200) {
  const r = await request.fetch(`${m.apiBaseUrl}${path}`, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, data });
  expect(r.status(), `${method} ${path}`).toBe(status);
  const body = await r.json();
  if (status < 400) expect(body.status).toBe("SUCCESS");
  return body.data;
}
async function preflight(request: APIRequestContext, m: Manifest) {
  await withDb(m, async () => {});
  // A token minted for the exact seeded lecturer/admin by the orchestrator, never in artifacts.
  const c = await call(request, m, env("QA_PREFLIGHT_TOKEN"), "GET", `/courses/${m.fixture.courseId}`);
  expect(c.id).toBe(m.fixture.courseId); expect(c.course_code).toBe(m.fixture.courseCode);
}
async function login(request: APIRequestContext, m: Manifest, role: "student" | "admin" | "lecturer") {
  const account = m.accounts[role];
  const result = await call(request, m, "", "POST", "/auth/login", { email: account.email, password: env(`QA_${role.toUpperCase()}_PASSWORD`) });
  expect(result.user.id).toBe(account.id); expect(result.accessToken).toMatch(/^[^.]+\.[^.]+\.[^.]+$/);
  return result;
}
async function setSession(page: Page, auth: any, lang: "vi" | "en", m: Manifest) {
  await page.addInitScript(({ auth, lang }) => {
    localStorage.setItem("edubranch-lang", lang);
    localStorage.setItem("edubranch-auth", JSON.stringify({ state: { user: auth.user, accessToken: auth.accessToken, refreshToken: null, isAuthenticated: true }, version: 0 }));
  }, { auth, lang });
  await page.route("**/api/v1/**", async route => {
    const url = route.request().url();
    // Abort wrong backend even for GET: never let a misconfigured frontend mutate another instance.
    if (!url.startsWith(`${m.apiBaseUrl}/`)) { await route.abort("blockedbyclient"); throw new Error("Frontend API target differs from manifest"); }
    await route.continue();
  });
}
function copy(lang: string, path: string): string {
  const locale = JSON.parse(readFileSync(join(root, `frontend/src/locales/${lang}.json`), "utf8"));
  const value = path.split(".").reduce((x, k) => x?.[k], locale);
  if (typeof value !== "string") throw new Error(`Existing locale key missing: ${path}`);
  return value;
}

test("manifest guard rejects wrong targets before transport mutations", async () => {
  const id = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const m: Manifest = { schemaVersion: 1, isolated: true, runId: "offline-guard", databaseName: "rcv03_offline_guard", apiBaseUrl: "http://127.0.0.1:18999/api/v1", frontendBaseUrl: "http://127.0.0.1:15999", fixture: { courseId: id(10), courseCode: "RCV03-offline-guard", publishedCaseId: id(11), draftCaseId: id(12) }, accounts: Object.fromEntries(["admin", "lecturer", "student", "outsider", "foreignLecturer"].map((r, n) => [r, { id: id(n + 1), email: `${r}.offline@isolated.edubranch.test` }])) as Manifest["accounts"] };
  let mutations = 0;
  const transport = () => { mutations++; };
  for (const args of [[m, "http://127.0.0.1:18998/api/v1", m.databaseName, m.runId, m.frontendBaseUrl], [m, m.apiBaseUrl, "rcv03_wrong_target", m.runId, m.frontendBaseUrl], [m, m.apiBaseUrl, m.databaseName, "other-run", m.frontendBaseUrl], [m, m.apiBaseUrl, m.databaseName, m.runId, "http://127.0.0.1:15998"], [null, m.apiBaseUrl, m.databaseName, m.runId, m.frontendBaseUrl]]) {
    expect(() => { guard(...args as [Manifest, string, string, string, string]); transport(); }).toThrow();
  }
  expect(mutations).toBe(0);
  expect(() => guard(m, m.apiBaseUrl, m.databaseName, m.runId, m.frontendBaseUrl)).not.toThrow();
});

for (const width of [1024, 1280, 1440, 1920]) for (const lang of ["vi", "en"] as const) {
  test(`real enrollment/profile/admin states ${width}px ${lang}`, async ({ browser, request }) => {
    test.setTimeout(120_000);
    const m = loadManifest();
    const round = env("QA_REVIEW_ROUND"); if (!/^[1-4]$/.test(round)) throw new Error("Explicit QA_REVIEW_ROUND 1..4 required");
    await preflight(request, m); // All mutations, including login, happen only after preflight.
    const student = await login(request, m, "student"), admin = await login(request, m, "admin"), lecturer = await login(request, m, "lecturer");
    const profile = await call(request, m, student.accessToken, "GET", "/users/me");
    const adminProfile = await call(request, m, admin.accessToken, "GET", "/users/me");
    const initial = await withDb(m, c => c.query("SELECT id FROM course_enrollments WHERE course_id=$1 AND student_id=$2", [m.fixture.courseId, m.accounts.student.id]));
    expect((initial as any).rows).toHaveLength(0);
    const context = await browser.newContext({ viewport: { width, height: 1024 } });
    const adminContext = await browser.newContext({ viewport: { width, height: 1024 } });
    const page = await context.newPage(), adminPage = await adminContext.newPage();
    const consoleErrors: string[] = [];
    page.on("pageerror", e => consoleErrors.push(e.message)); adminPage.on("pageerror", e => consoleErrors.push(e.message));
    const evidence = join(root, `docs/qa/evidence/recovery-enrollment/${m.runId}/browser/round-${round}/${width}-${lang}`); mkdirSync(evidence, { recursive: true });
    const shot = async (p: Page, name: string) => { const target=join(evidence, `${name}.png`); if(existsSync(target)) throw new Error("Screenshot exists; use fresh round/run"); await p.screenshot({ path: target, fullPage: true }); };
    const failures: unknown[] = [];
    try {
      // Profile page applies the backend preference: set actual fixture language, not only storage.
      const studentLanguage = await call(request, m, student.accessToken, "PATCH", "/users/me", { language: lang }); expect(studentLanguage.language).toBe(lang);
      const adminLanguage = await call(request, m, admin.accessToken, "PATCH", "/users/me", { language: lang }); expect(adminLanguage.language).toBe(lang);
      await setSession(page, student, lang, m); await setSession(adminPage, admin, lang, m);
      let releaseLoading!: () => void;
      const loadingGate = new Promise<void>(resolve => { releaseLoading = resolve; });
      let loadingSeen!: () => void;
      const loadingRequest = new Promise<void>(resolve => { loadingSeen = resolve; });
      const delayCourses = async (route: any) => { loadingSeen(); await loadingGate; await route.continue(); };
      await page.route(`${m.apiBaseUrl}/student/courses`, delayCourses);
      try {
        await page.goto(`${m.frontendBaseUrl}/student/courses`); await loadingRequest;
        await expect(page.locator(".animate-pulse").first()).toBeVisible(); await shot(page, "courses-loading");
      } finally { releaseLoading(); await page.unroute(`${m.apiBaseUrl}/student/courses`, delayCourses); }
      await page.goto(`${m.frontendBaseUrl}/student/courses`); await expect(page.getByRole("main")).toBeVisible(); await expect(page.getByText(copy(lang, "g5.courses.emptyTitle"), { exact: true })).toBeVisible(); await expect(page.getByText(m.fixture.courseCode, { exact: true })).toHaveCount(0);
      await shot(page, "courses-before");
      await page.getByRole("button", { name: copy(lang, "g5.courses.join"), exact: true }).first().click();
      const dialog = page.getByRole("dialog"); await expect(dialog).toBeVisible();
      await dialog.getByRole("textbox").fill(`BAD-${m.runId}`.slice(0, 32));
      await dialog.getByRole("button", { name: copy(lang, "g5.courses.joinSubmit"), exact: true }).click(); await expect(dialog.getByRole("alert")).toBeVisible(); await shot(page, "invalid-invite");
      const invite = await call(request, m, lecturer.accessToken, "GET", `/courses/${m.fixture.courseId}/invite-code`); expect(invite.isActive).toBe(true);
      await dialog.getByRole("textbox").fill(invite.inviteCode);
      await dialog.getByRole("button", { name: copy(lang, "g5.courses.joinSubmit"), exact: true }).click(); await expect(dialog).not.toBeVisible(); await expect(page.getByText(m.fixture.courseCode, { exact: true })).toBeVisible(); await shot(page, "joined-course");
      await page.goto(`${m.frontendBaseUrl}/student/desk`); await expect(page.getByRole("main")).toBeVisible(); await shot(page, "student-desk");
      await page.goto(`${m.frontendBaseUrl}/student/profile`); await page.getByRole("button", { name: copy(lang, "g4.profile.editProfile"), exact: true }).click();
      const edit = page.getByRole("dialog"); await edit.getByRole("textbox").first().fill(`RCV03 ${lang} ${width}`);
      const saved = page.waitForResponse(r => r.url() === `${m.apiBaseUrl}/users/me` && r.request().method() === "PATCH");
      await edit.getByRole("button", { name: copy(lang, "g4.profile.saveChanges"), exact: true }).click(); expect((await saved).status()).toBe(200); await expect(edit).not.toBeVisible();
      const updated = await call(request, m, student.accessToken, "GET", "/users/me"); expect(updated.fullName).toBe(`RCV03 ${lang} ${width}`); await shot(page, "profile-saved");
      // PrivateRoute renders ForbiddenPage inline for a wrong role; it does not redirect.
      await page.goto(`${m.frontendBaseUrl}/admin/users`);
      await expect(page.getByRole("heading", { level: 1, name: copy(lang, "states.forbidden.title"), exact: true })).toBeVisible();
      await expect(page.getByText(copy(lang, "states.forbidden.code"), { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: copy(lang, "states.forbidden.home"), exact: true })).toHaveAttribute("href", ROLE_HOME.STUDENT);
      await expect(page.getByRole("table")).toHaveCount(0);
      await expect(page.getByPlaceholder(copy(lang, "g6.users.searchPlaceholder"))).toHaveCount(0);
      await shot(page, "student-admin-forbidden");
      await adminPage.goto(`${m.frontendBaseUrl}/admin/users`); await expect(adminPage.getByRole("main")).toBeVisible();
      await adminPage.getByPlaceholder(copy(lang, "g6.users.searchPlaceholder")).fill(m.accounts.student.email);
      const row = adminPage.getByRole("row").filter({ hasText: m.accounts.student.email }); await expect(row).toHaveCount(1); await shot(adminPage, "admin-filtered");
      await row.getByRole("button", { name: copy(lang, "g6.users.action.lock"), exact: true }).click();
      const lock = adminPage.getByRole("dialog"); await shot(adminPage, "admin-lock-confirm");
      const locked = adminPage.waitForResponse(r => r.url() === `${m.apiBaseUrl}/admin/users/${m.accounts.student.id}/status` && r.request().method() === "PATCH");
      await lock.getByRole("button", { name: copy(lang, "g6.users.dialog.lockConfirm"), exact: true }).click(); expect((await locked).status()).toBe(200); await expect(lock).not.toBeVisible(); await shot(adminPage, "admin-user-locked");
      await row.getByRole("button", { name: copy(lang, "g6.users.action.unlock"), exact: true }).click();
      await adminPage.getByRole("dialog").getByRole("button", { name: copy(lang, "g6.users.dialog.unlockConfirm"), exact: true }).click(); await expect(adminPage.getByRole("dialog")).not.toBeVisible();
      expect(consoleErrors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await adminPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    } catch (error) {
      failures.push(error);
    } finally {
      // Exact seeded account restored even if a UI assertion, unlock, or request failed.
      const restoration = [
        async () => { await call(request, m, admin.accessToken, "PATCH", `/admin/users/${m.accounts.student.id}/status`, { status: "ACTIVE" }); },
        async () => { const restored = await call(request, m, student.accessToken, "PATCH", "/users/me", { fullName: profile.fullName, language: profile.language }); expect(restored.fullName).toBe(profile.fullName); expect(restored.language).toBe(profile.language); },
        async () => { const restored = await call(request, m, admin.accessToken, "PATCH", "/users/me", { fullName: adminProfile.fullName, language: adminProfile.language }); expect(restored.language).toBe(adminProfile.language); },
        async () => { await withDb(m, async c => { const inserted=await c.query("SELECT id FROM course_enrollments WHERE course_id=$1 AND student_id=$2", [m.fixture.courseId,m.accounts.student.id]); expect(inserted.rows.length).toBeLessThanOrEqual(1); for(const e of inserted.rows) await c.query("DELETE FROM course_enrollments WHERE id=$1 AND course_id=$2 AND student_id=$3", [e.id,m.fixture.courseId,m.accounts.student.id]); }); },
      ];
      for (const restore of [...restoration, () => context.close(), () => adminContext.close()]) {
        try { await restore(); } catch (error) { failures.push(error); }
      }
    }
    if (failures.length === 1) throw failures[0];
    if (failures.length) throw new AggregateError(failures, "Role isolation or fixture restoration failed");
  });
}
