# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: enrollment-role-isolation.spec.ts >> real enrollment/profile/admin states 1024px vi
- Location: tests\e2e\enrollment-role-isolation.spec.ts:111:3

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /\/student\/403$/
Received string:  "http://127.0.0.1:15173/admin/users"
Timeout: 5000ms

Call log:
  - Expect "toHaveURL" with timeout 5000ms
    14 × locator resolved to <html lang="vi">…</html>
       - unexpected value "http://127.0.0.1:15173/admin/users"

```

```yaml
- main:
  - paragraph: "403"
  - heading "Bạn không có quyền truy cập trang này" [level=1]
  - paragraph: Trang Quản lý người dùng chỉ dành cho quản trị viên. Bạn đang đăng nhập với vai trò Sinh viên.
  - button "Đăng nhập tài khoản khác"
  - link "Về trang của tôi":
    - /url: /student
  - paragraph:
    - text: Nếu bạn cho rằng đây là nhầm lẫn, liên hệ giảng viên phụ trách hoặc
    - link "support@edubranch.ai":
      - /url: mailto:support@edubranch.ai
    - text: .
```

# Test source

```ts
  58  |   } finally { await client.end(); }
  59  | }
  60  | async function call(request: APIRequestContext, m: Manifest, token: string, method: string, path: string, data?: unknown, status = 200) {
  61  |   const r = await request.fetch(`${m.apiBaseUrl}${path}`, { method, headers: token ? { Authorization: `Bearer ${token}` } : {}, data });
  62  |   expect(r.status(), `${method} ${path}`).toBe(status);
  63  |   const body = await r.json();
  64  |   if (status < 400) expect(body.status).toBe("SUCCESS");
  65  |   return body.data;
  66  | }
  67  | async function preflight(request: APIRequestContext, m: Manifest) {
  68  |   await withDb(m, async () => {});
  69  |   // A token minted for the exact seeded lecturer/admin by the orchestrator, never in artifacts.
  70  |   const c = await call(request, m, env("QA_PREFLIGHT_TOKEN"), "GET", `/courses/${m.fixture.courseId}`);
  71  |   expect(c.id).toBe(m.fixture.courseId); expect(c.course_code).toBe(m.fixture.courseCode);
  72  | }
  73  | async function login(request: APIRequestContext, m: Manifest, role: "student" | "admin" | "lecturer") {
  74  |   const account = m.accounts[role];
  75  |   const result = await call(request, m, "", "POST", "/auth/login", { email: account.email, password: env(`QA_${role.toUpperCase()}_PASSWORD`) });
  76  |   expect(result.user.id).toBe(account.id); expect(result.accessToken).toMatch(/^[^.]+\.[^.]+\.[^.]+$/);
  77  |   return result;
  78  | }
  79  | async function setSession(page: Page, auth: any, lang: "vi" | "en", m: Manifest) {
  80  |   await page.addInitScript(({ auth, lang }) => {
  81  |     localStorage.setItem("edubranch-lang", lang);
  82  |     localStorage.setItem("edubranch-auth", JSON.stringify({ state: { user: auth.user, accessToken: auth.accessToken, refreshToken: null, isAuthenticated: true }, version: 0 }));
  83  |   }, { auth, lang });
  84  |   await page.route("**/api/v1/**", async route => {
  85  |     const url = route.request().url();
  86  |     // Abort wrong backend even for GET: never let a misconfigured frontend mutate another instance.
  87  |     if (!url.startsWith(`${m.apiBaseUrl}/`)) { await route.abort("blockedbyclient"); throw new Error("Frontend API target differs from manifest"); }
  88  |     await route.continue();
  89  |   });
  90  | }
  91  | function copy(lang: string, path: string): string {
  92  |   const locale = JSON.parse(readFileSync(join(root, `frontend/src/locales/${lang}.json`), "utf8"));
  93  |   const value = path.split(".").reduce((x, k) => x?.[k], locale);
  94  |   if (typeof value !== "string") throw new Error(`Existing locale key missing: ${path}`);
  95  |   return value;
  96  | }
  97  | 
  98  | test("manifest guard rejects wrong targets before transport mutations", async () => {
  99  |   const id = (n: number) => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  100 |   const m: Manifest = { schemaVersion: 1, isolated: true, runId: "offline-guard", databaseName: "rcv03_offline_guard", apiBaseUrl: "http://127.0.0.1:18999/api/v1", frontendBaseUrl: "http://127.0.0.1:15999", fixture: { courseId: id(10), courseCode: "RCV03-offline-guard", publishedCaseId: id(11), draftCaseId: id(12) }, accounts: Object.fromEntries(["admin", "lecturer", "student", "outsider", "foreignLecturer"].map((r, n) => [r, { id: id(n + 1), email: `${r}.offline@isolated.edubranch.test` }])) as Manifest["accounts"] };
  101 |   let mutations = 0;
  102 |   const transport = () => { mutations++; };
  103 |   for (const args of [[m, "http://127.0.0.1:18998/api/v1", m.databaseName, m.runId, m.frontendBaseUrl], [m, m.apiBaseUrl, "rcv03_wrong_target", m.runId, m.frontendBaseUrl], [m, m.apiBaseUrl, m.databaseName, "other-run", m.frontendBaseUrl], [m, m.apiBaseUrl, m.databaseName, m.runId, "http://127.0.0.1:15998"], [null, m.apiBaseUrl, m.databaseName, m.runId, m.frontendBaseUrl]]) {
  104 |     expect(() => { guard(...args as [Manifest, string, string, string, string]); transport(); }).toThrow();
  105 |   }
  106 |   expect(mutations).toBe(0);
  107 |   expect(() => guard(m, m.apiBaseUrl, m.databaseName, m.runId, m.frontendBaseUrl)).not.toThrow();
  108 | });
  109 | 
  110 | for (const width of [1024, 1280, 1440, 1920]) for (const lang of ["vi", "en"] as const) {
  111 |   test(`real enrollment/profile/admin states ${width}px ${lang}`, async ({ browser, request }) => {
  112 |     test.setTimeout(120_000);
  113 |     const m = loadManifest();
  114 |     const round = env("QA_REVIEW_ROUND"); if (!/^[1-4]$/.test(round)) throw new Error("Explicit QA_REVIEW_ROUND 1..4 required");
  115 |     await preflight(request, m); // All mutations, including login, happen only after preflight.
  116 |     const student = await login(request, m, "student"), admin = await login(request, m, "admin"), lecturer = await login(request, m, "lecturer");
  117 |     const profile = await call(request, m, student.accessToken, "GET", "/users/me");
  118 |     const adminProfile = await call(request, m, admin.accessToken, "GET", "/users/me");
  119 |     const initial = await withDb(m, c => c.query("SELECT id FROM course_enrollments WHERE course_id=$1 AND student_id=$2", [m.fixture.courseId, m.accounts.student.id]));
  120 |     expect((initial as any).rows).toHaveLength(0);
  121 |     const context = await browser.newContext({ viewport: { width, height: 1024 } });
  122 |     const adminContext = await browser.newContext({ viewport: { width, height: 1024 } });
  123 |     const page = await context.newPage(), adminPage = await adminContext.newPage();
  124 |     const consoleErrors: string[] = [];
  125 |     page.on("pageerror", e => consoleErrors.push(e.message)); adminPage.on("pageerror", e => consoleErrors.push(e.message));
  126 |     const evidence = join(root, `docs/qa/evidence/recovery-enrollment/${m.runId}/browser/round-${round}/${width}-${lang}`); mkdirSync(evidence, { recursive: true });
  127 |     const shot = async (p: Page, name: string) => { const target=join(evidence, `${name}.png`); if(existsSync(target)) throw new Error("Screenshot exists; use fresh round/run"); await p.screenshot({ path: target, fullPage: true }); };
  128 |     try {
  129 |       // Profile page applies the backend preference: set actual fixture language, not only storage.
  130 |       const studentLanguage = await call(request, m, student.accessToken, "PATCH", "/users/me", { language: lang }); expect(studentLanguage.language).toBe(lang);
  131 |       const adminLanguage = await call(request, m, admin.accessToken, "PATCH", "/users/me", { language: lang }); expect(adminLanguage.language).toBe(lang);
  132 |       await setSession(page, student, lang, m); await setSession(adminPage, admin, lang, m);
  133 |       let releaseLoading!: () => void;
  134 |       const loadingGate = new Promise<void>(resolve => { releaseLoading = resolve; });
  135 |       let loadingSeen!: () => void;
  136 |       const loadingRequest = new Promise<void>(resolve => { loadingSeen = resolve; });
  137 |       const delayCourses = async (route: any) => { loadingSeen(); await loadingGate; await route.continue(); };
  138 |       await page.route(`${m.apiBaseUrl}/student/courses`, delayCourses);
  139 |       try {
  140 |         await page.goto(`${m.frontendBaseUrl}/student/courses`); await loadingRequest;
  141 |         await expect(page.locator(".animate-pulse").first()).toBeVisible(); await shot(page, "courses-loading");
  142 |       } finally { releaseLoading(); await page.unroute(`${m.apiBaseUrl}/student/courses`, delayCourses); }
  143 |       await page.goto(`${m.frontendBaseUrl}/student/courses`); await expect(page.getByRole("main")).toBeVisible(); await expect(page.getByText(copy(lang, "g5.courses.emptyTitle"), { exact: true })).toBeVisible(); await expect(page.getByText(m.fixture.courseCode, { exact: true })).toHaveCount(0);
  144 |       await shot(page, "courses-before");
  145 |       await page.getByRole("button", { name: copy(lang, "g5.courses.join"), exact: true }).first().click();
  146 |       const dialog = page.getByRole("dialog"); await expect(dialog).toBeVisible();
  147 |       await dialog.getByRole("textbox").fill(`BAD-${m.runId}`.slice(0, 32));
  148 |       await dialog.getByRole("button", { name: copy(lang, "g5.courses.joinSubmit"), exact: true }).click(); await expect(dialog.getByRole("alert")).toBeVisible(); await shot(page, "invalid-invite");
  149 |       const invite = await call(request, m, lecturer.accessToken, "GET", `/courses/${m.fixture.courseId}/invite-code`); expect(invite.isActive).toBe(true);
  150 |       await dialog.getByRole("textbox").fill(invite.inviteCode);
  151 |       await dialog.getByRole("button", { name: copy(lang, "g5.courses.joinSubmit"), exact: true }).click(); await expect(dialog).not.toBeVisible(); await expect(page.getByText(m.fixture.courseCode, { exact: true })).toBeVisible(); await shot(page, "joined-course");
  152 |       await page.goto(`${m.frontendBaseUrl}/student/desk`); await expect(page.getByRole("main")).toBeVisible(); await shot(page, "student-desk");
  153 |       await page.goto(`${m.frontendBaseUrl}/student/profile`); await page.getByRole("button", { name: copy(lang, "g4.profile.editProfile"), exact: true }).click();
  154 |       const edit = page.getByRole("dialog"); await edit.getByRole("textbox").first().fill(`RCV03 ${lang} ${width}`);
  155 |       const saved = page.waitForResponse(r => r.url() === `${m.apiBaseUrl}/users/me` && r.request().method() === "PATCH");
  156 |       await edit.getByRole("button", { name: copy(lang, "g4.profile.saveChanges"), exact: true }).click(); expect((await saved).status()).toBe(200); await expect(edit).not.toBeVisible();
  157 |       const updated = await call(request, m, student.accessToken, "GET", "/users/me"); expect(updated.fullName).toBe(`RCV03 ${lang} ${width}`); await shot(page, "profile-saved");
> 158 |       await page.goto(`${m.frontendBaseUrl}/admin/users`); await expect(page).toHaveURL(/\/student\/403$/); await shot(page, "student-admin-forbidden");
      |                                                                               ^ Error: expect(page).toHaveURL(expected) failed
  159 |       await adminPage.goto(`${m.frontendBaseUrl}/admin/users`); await expect(adminPage.getByRole("main")).toBeVisible();
  160 |       await adminPage.getByPlaceholder(copy(lang, "g6.users.searchPlaceholder")).fill(m.accounts.student.email);
  161 |       const row = adminPage.getByRole("row").filter({ hasText: m.accounts.student.email }); await expect(row).toHaveCount(1); await shot(adminPage, "admin-filtered");
  162 |       await row.getByRole("button", { name: copy(lang, "g6.users.action.lock"), exact: true }).click();
  163 |       const lock = adminPage.getByRole("dialog"); await shot(adminPage, "admin-lock-confirm");
  164 |       const locked = adminPage.waitForResponse(r => r.url() === `${m.apiBaseUrl}/admin/users/${m.accounts.student.id}/status` && r.request().method() === "PATCH");
  165 |       await lock.getByRole("button", { name: copy(lang, "g6.users.dialog.lockConfirm"), exact: true }).click(); expect((await locked).status()).toBe(200); await expect(lock).not.toBeVisible(); await shot(adminPage, "admin-user-locked");
  166 |       await row.getByRole("button", { name: copy(lang, "g6.users.action.unlock"), exact: true }).click();
  167 |       await adminPage.getByRole("dialog").getByRole("button", { name: copy(lang, "g6.users.dialog.unlockConfirm"), exact: true }).click(); await expect(adminPage.getByRole("dialog")).not.toBeVisible();
  168 |       expect(consoleErrors).toEqual([]);
  169 |       expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  170 |       expect(await adminPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  171 |     } finally {
  172 |       // Exact seeded account restored even if a UI assertion, unlock, or request failed.
  173 |       const failures: unknown[] = [];
  174 |       const restoration = [
  175 |         async () => { await call(request, m, admin.accessToken, "PATCH", `/admin/users/${m.accounts.student.id}/status`, { status: "ACTIVE" }); },
  176 |         async () => { const restored = await call(request, m, student.accessToken, "PATCH", "/users/me", { fullName: profile.fullName, language: profile.language }); expect(restored.fullName).toBe(profile.fullName); expect(restored.language).toBe(profile.language); },
  177 |         async () => { const restored = await call(request, m, admin.accessToken, "PATCH", "/users/me", { fullName: adminProfile.fullName, language: adminProfile.language }); expect(restored.language).toBe(adminProfile.language); },
  178 |         async () => { await withDb(m, async c => { const inserted=await c.query("SELECT id FROM course_enrollments WHERE course_id=$1 AND student_id=$2", [m.fixture.courseId,m.accounts.student.id]); expect(inserted.rows.length).toBeLessThanOrEqual(1); for(const e of inserted.rows) await c.query("DELETE FROM course_enrollments WHERE id=$1 AND course_id=$2 AND student_id=$3", [e.id,m.fixture.courseId,m.accounts.student.id]); }); },
  179 |       ];
  180 |       try { for (const restore of restoration) { try { await restore(); } catch (error) { failures.push(error); } } }
  181 |       finally { await context.close(); await adminContext.close(); }
  182 |       if (failures.length) throw new AggregateError(failures, "Exact fixture restoration failed");
  183 |     }
  184 |   });
  185 | }
  186 | 
```