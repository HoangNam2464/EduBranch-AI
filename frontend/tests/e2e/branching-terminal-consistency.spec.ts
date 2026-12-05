import { test, expect, type Page, type APIRequestContext, type TestInfo } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { PATHS, buildPath } from "../../src/routes/paths";

type Fixture = { caseId: string; rootNodeId: string; optionId: string; terminalNodeId: string };
type Manifest = {
  isolated: true; environment: string; runId: string; frontendURL: string; apiURL: string;
  database: { host: string; port: number; name: string; user: string };
  courseId: string; courseCode: string; lecturerEmail: string; studentEmail: string;
  invalidCaseId: string; cases: Record<string, Fixture>;
  studentEnrolled: boolean; draftCaseId: string; reviewStudyCases: Record<string, string>;
};
const require = createRequire(import.meta.url);
const { Client } = require("../../../backend/node_modules/pg");
const env = (key: string): string => {
  const value = process.env[key];
  if (!value) throw new Error(`Required explicit ${key}; no demo/fallback target is permitted`);
  return value;
};
const copy = (language: string, key: string): string => {
  const values = JSON.parse(readFileSync(new URL(`../../src/locales/${language}.json`, import.meta.url), "utf8"));
  return key.split(".").reduce((value, part) => value[part], values);
};

async function preflight(request: APIRequestContext, key: string): Promise<{ manifest: Manifest; fixture: Fixture }> {
  const manifest: Manifest = JSON.parse(readFileSync(env("QA02_MANIFEST"), "utf8"));
  expect(manifest.isolated).toBe(true);
  expect(manifest.environment).toMatch(/^RCV02/);
  expect(manifest.runId.length).toBeGreaterThan(0);
  expect(manifest.frontendURL).toBe(env("QA02_FRONTEND_URL"));
  expect(manifest.apiURL).toBe(env("QA02_API_URL"));
  expect(manifest.database.name).toBe(env("QA02_DATABASE"));
  expect(manifest.database.name).toMatch(/^rcv02_/);
  const fixture = manifest.cases[key];
  expect(fixture, `Fresh isolated fixture required for ${key}`).toBeTruthy();
  const db = new Client({ host: manifest.database.host, port: manifest.database.port,
    database: manifest.database.name, user: manifest.database.user, password: env("QA02_PG_PASSWORD"), connectionTimeoutMillis: 5000 });
  try {
    await db.connect();
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const identity = await db.query("SELECT current_database() AS database,id,course_code FROM courses WHERE id=$1", [manifest.courseId]);
    expect(identity.rows).toEqual([{ database: manifest.database.name, id: manifest.courseId, course_code: manifest.courseCode }]);
    const target = await db.query("SELECT course_id,status,root_node_id FROM cases WHERE id=$1", [fixture.caseId]);
    expect(target.rows).toEqual([{ course_id: manifest.courseId, status: "DRAFT", root_node_id: fixture.rootNodeId }]);
    const invalid = await db.query("SELECT course_id,status FROM cases WHERE id=$1", [manifest.invalidCaseId]);
    expect(invalid.rows[0]?.course_id).toBe(manifest.courseId);
    expect(["DRAFT", "APPROVED"]).toContain(invalid.rows[0]?.status);
    const invalidLinks = await db.query("SELECT COUNT(*)::int AS count FROM case_options o JOIN case_nodes n ON n.id=o.node_id WHERE n.case_id=$1 AND o.next_node_id IS NULL", [manifest.invalidCaseId]);
    expect(invalidLinks.rows[0].count).toBeGreaterThan(0);
    const reviewStudy = await db.query("SELECT course_id,status,learning_mode FROM cases WHERE id=$1", [manifest.reviewStudyCases[key]]);
    expect(reviewStudy.rows).toEqual([{ course_id: manifest.courseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" }]);
    const draft = await db.query("SELECT course_id,status FROM cases WHERE id=$1", [manifest.draftCaseId]);
    expect(draft.rows).toEqual([{ course_id: manifest.courseId, status: "DRAFT" }]);
    const enrollment = await db.query("SELECT COUNT(*)::int AS count FROM course_enrollments e JOIN users u ON u.id=e.student_id WHERE e.course_id=$1 AND u.email=$2", [manifest.courseId, manifest.studentEmail]);
    expect(enrollment.rows[0].count).toBe(manifest.studentEnrolled ? 1 : 0);
    await db.query("ROLLBACK");
  } finally { await db.end(); }
  // A pre-minted lecturer token performs only GETs. No login/refresh or other mutation precedes target identity checks.
  const headers = { Authorization: `Bearer ${env("QA02_PREFLIGHT_TOKEN")}` };
  const course = await request.get(`${manifest.apiURL}/courses/${manifest.courseId}`, { headers });
  expect(course.status()).toBe(200);
  const courseData = (await course.json()).data;
  expect(courseData.id).toBe(manifest.courseId);
  expect(courseData.course_code ?? courseData.courseCode).toBe(manifest.courseCode);
  const caseResponse = await request.get(`${manifest.apiURL}/cases/${fixture.caseId}`, { headers });
  expect(caseResponse.status()).toBe(200);
  const data = (await caseResponse.json()).data;
  expect(data.course_id).toBe(manifest.courseId);
  expect(data.status).toBe("DRAFT");
  expect(data.root_node_id).toBe(fixture.rootNodeId);
  const root = data.nodes.find((node: { id: string }) => node.id === fixture.rootNodeId);
  expect(root.is_terminal).toBe(false);
  expect(root.options).toHaveLength(2);
  expect(root.options.find((option: { id: string }) => option.id === fixture.optionId).next_node_id).toBe(fixture.terminalNodeId);
  const terminal = data.nodes.find((node: { id: string }) => node.id === fixture.terminalNodeId);
  expect(terminal.is_terminal).toBe(true); expect(terminal.options).toEqual([]);
  env("QA02_LECTURER_PASSWORD"); env("QA02_STUDENT_PASSWORD");
  return { manifest, fixture };
}

async function login(page: Page, manifest: Manifest, role: "LECTURER" | "STUDENT", language: string) {
  await page.goto(`${manifest.frontendURL}${PATHS.AUTH.LOGIN}`);
  await page.evaluate((lang) => { localStorage.removeItem("edubranch-auth"); localStorage.setItem("edubranch-lang", lang); }, language);
  await page.reload();
  await page.locator('input[type="email"]').fill(role === "LECTURER" ? manifest.lecturerEmail : manifest.studentEmail);
  await page.locator('input[type="password"]').fill(env(role === "LECTURER" ? "QA02_LECTURER_PASSWORD" : "QA02_STUDENT_PASSWORD"));
  const response = page.waitForResponse(r => r.url() === `${manifest.apiURL}/auth/login` && r.request().method() === "POST");
  await page.locator('button[type="submit"]').click();
  expect((await response).status()).toBe(200);
  await expect(page).toHaveURL(role === "LECTURER" ? /\/lecturer/ : /\/student/);
}

async function screenshot(page: Page, info: TestInfo, stage: string) {
  await info.attach(stage, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
}

async function protectApiTarget(page: Page, apiURL: string, errors: string[]) {
  await page.route("**/api/v1/**", async route => {
    if (!route.request().url().startsWith(`${apiURL}/`)) {
      errors.push("Frontend API target differs from the isolated manifest");
      await route.abort("blockedbyclient");
      return;
    }
    await route.continue();
  });
}

test("outbound target guard blocks a wrong backend before any mutation reaches transport", async ({ page }) => {
  let mutations = 0;
  const server = createServer((request, response) => {
    if (request.method === "POST") mutations++;
    response.writeHead(200, { "Content-Type": "text/html" });
    response.end("<title>Isolated guard probe</title>");
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Local guard probe did not bind");
    const wrongOrigin = `http://127.0.0.1:${address.port}`;
    await page.goto(wrongOrigin);
    const blocked: string[] = [];
    await protectApiTarget(page, "http://127.0.0.1:1/api/v1", blocked);
    const failed = await page.evaluate(async url => {
      try { await fetch(url, { method: "POST", body: "guard-probe" }); return false; }
      catch { return true; }
    }, `${wrongOrigin}/api/v1/guard-probe`);
    expect(failed).toBe(true);
    expect(blocked).toEqual(["Frontend API target differs from the isolated manifest"]);
    expect(mutations).toBe(0);
  } finally {
    await page.goto("about:blank");
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

for (const language of ["vi", "en"]) for (const width of [1024, 1280, 1440, 1920]) {
  test(`Terminal A real editor/player/review/statistics ${language} ${width}`, async ({ page, request }, info) => {
    test.setTimeout(90000);
    const { manifest, fixture } = await preflight(request, `${language}-${width}`);
    await page.setViewportSize({ width, height: 1024 });
    const jsErrors: string[] = [];
    page.on("pageerror", error => jsErrors.push(error.message));
    // Preflight identifies the API and DB; this also prevents a misconfigured frontend
    // from sending login or later mutations to a different backend.
    await protectApiTarget(page, manifest.apiURL, jsErrors);
    const t = (key: string) => copy(language, key);
    await login(page, manifest, "LECTURER", language);
    const editorPath = buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: fixture.caseId });
    let releaseLoad!: () => void;
    const load = new Promise<void>(resolve => { releaseLoad = resolve; });
    await page.route(`${manifest.apiURL}/cases/${fixture.caseId}`, async route => { await load; await route.continue(); }, { times: 1 });
    await page.goto(`${manifest.frontendURL}${editorPath}`);
    await expect(page.getByRole("main")).toBeVisible();
    await screenshot(page, info, "editor-loading"); releaseLoad();
    const situation = page.locator('textarea').first();
    await expect(situation).toBeVisible();
    // Removing the last option must not hide the existing recovery control.
    const removeOption = page.getByRole("button", { name: t("caseReview.branching.deleteOption"), exact: true });
    await expect(removeOption).toHaveCount(2);
    await removeOption.first().click();
    await removeOption.first().click();
    const addOption = page.getByRole("button", { name: t("caseReview.branching.addOption"), exact: true });
    await expect(addOption).toBeVisible();
    await expect(addOption).toBeEnabled();
    await addOption.click();
    await expect(removeOption).toHaveCount(1);
    // Discard only these unsaved test edits; persisted option identities must survive.
    await page.reload();
    await expect(removeOption).toHaveCount(2);
    const edited = `${await situation.inputValue()} ${manifest.runId}-${language}-${width}`;
    await situation.fill(edited);
    const saveResponse = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/nodes/${fixture.rootNodeId}`) && r.request().method() === "PUT");
    const reviewed = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/status`) && r.request().method() === "PATCH");
    await page.getByRole("button", { name: t("caseReview.bar.saveAndReview"), exact: true }).click();
    expect((await saveResponse).status()).toBe(200); expect((await reviewed).status()).toBe(200);
    await page.reload(); await expect(situation).toHaveValue(edited);
    await expect(page.getByText(t("caseReview.branching.treeValid"), { exact: true })).toBeVisible();
    const token = await page.evaluate(() => JSON.parse(localStorage.getItem("edubranch-auth")!).state.accessToken as string);
    const headers = { Authorization: `Bearer ${token}` };
    const saved = (await (await request.get(`${manifest.apiURL}/cases/${fixture.caseId}`, { headers })).json()).data;
    expect(saved.nodes.find((n: { id: string }) => n.id === fixture.rootNodeId).options.find((o: { id: string }) => o.id === fixture.optionId).next_node_id).toBe(fixture.terminalNodeId);
    await screenshot(page, info, "editor-save-reload");
    const approved = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/status`) && r.request().method() === "PATCH");
    await page.getByRole("button", { name: t("caseReview.bar.approve"), exact: true }).click();
    expect((await approved).status()).toBe(200);
    await page.getByRole("button", { name: t("caseReview.bar.publishForStudents"), exact: true }).click();
    await screenshot(page, info, "publish-dialog");
    const published = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/status`) && r.request().method() === "PATCH");
    await page.getByRole("dialog").getByRole("button", { name: t("caseReview.publishModal.confirm"), exact: true }).click();
    expect((await published).status()).toBe(200);
    const invalid = (await (await request.get(`${manifest.apiURL}/cases/${manifest.invalidCaseId}`, { headers })).json()).data;
    for (const status of invalid.status === "DRAFT" ? ["REVIEWED", "APPROVED"] : []) {
      expect((await request.patch(`${manifest.apiURL}/cases/${manifest.invalidCaseId}/status`, { headers, data: { status } })).status()).toBe(200);
    }
    expect((await request.patch(`${manifest.apiURL}/cases/${manifest.invalidCaseId}/status`, { headers, data: { status: "PUBLISHED" } })).status()).toBe(400);
    await page.goto(`${manifest.frontendURL}${buildPath(PATHS.LECTURER.CASE_REVIEW, { caseId: manifest.invalidCaseId })}`);
    await expect(page.getByText(t("caseReview.branching.treeValid"), { exact: true })).toHaveCount(0);
    await screenshot(page, info, "invalid-graph");
    await login(page, manifest, "STUDENT", language);
    const studentToken = await page.evaluate(() => JSON.parse(localStorage.getItem("edubranch-auth")!).state.accessToken as string);
    const studentHeaders = { Authorization: `Bearer ${studentToken}` };
    expect((await request.get(`${manifest.apiURL}/courses/${manifest.courseId}`, { headers: studentHeaders })).status()).toBe(manifest.studentEnrolled ? 200 : 403);
    expect((await request.get(`${manifest.apiURL}/cases/${fixture.caseId}`, { headers: studentHeaders })).status()).toBe(200);
    expect((await request.get(`${manifest.apiURL}/cases/${manifest.draftCaseId}`, { headers: studentHeaders })).status()).toBe(403);
    await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: fixture.caseId })}`);
    if (!manifest.studentEnrolled) await expect(page.getByText(manifest.courseCode, { exact: true })).toHaveCount(0);
    const started = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/branching-attempts`) && r.request().method() === "POST");
    await page.getByRole("button", { name: t("g5.player.startFirst"), exact: true }).click();
    const startedResponse = await started; expect(startedResponse.status()).toBe(201);
    const attemptId = (await startedResponse.json()).data.id;
    const options = page.getByRole("radiogroup").getByRole("radio");
    await expect(options).toHaveCount(2);
    let stepPosts = 0;
    page.on("request", (req) => {
      if (req.url().endsWith(`/branching-attempts/${attemptId}/step`) && req.method() === "POST") stepPosts += 1;
    });
    await options.first().press("Space");
    await expect(options.first()).toBeChecked();
    await page.keyboard.press("ArrowRight");
    await expect(options.nth(1)).toBeChecked();
    await page.keyboard.press("ArrowLeft");
    await expect(options.first()).toBeChecked();
    expect(stepPosts).toBe(0);
    await screenshot(page, info, "player-decision");
    const chosen = page.waitForResponse(r => r.url().endsWith(`/branching-attempts/${attemptId}/step`) && r.request().method() === "POST");
    await page.getByRole("button", { name: t("g5.player.chooseOption").replace("{{key}}", "A"), exact: true }).click();
    const doneResponse = await chosen; expect(doneResponse.status()).toBe(201);
    expect(stepPosts).toBe(1);
    const done = (await doneResponse.json()).data;
    expect(done).toMatchObject({ currentNodeId: fixture.terminalNodeId, outcomeNodeId: fixture.terminalNodeId, isCompleted: true });
    await screenshot(page, info, "terminal-outcome");
    await page.getByRole("button", { name: t("g5.player.toReview"), exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/attempt/${attemptId}/review$`));
    await expect(page.getByText(done.steps[0].consequence, { exact: true }).first()).toBeVisible();
    await screenshot(page, info, "journey-review");
    await page.getByRole("button", { name: t("g5.review.toReflection"), exact: true }).click();
    await expect(page.locator("#reflection-text")).toBeVisible();
    await screenshot(page, info, "reflection-with-optional-course");
    await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.CASE_HISTORY, { caseId: fixture.caseId })}`);
    await expect(page.locator("table tbody tr")).toHaveCount(1);
    await expect(page.locator("table tbody tr").getByText("#1", { exact: true })).toBeVisible();
    await screenshot(page, info, "attempt-history");
    const reviewCaseId = manifest.reviewStudyCases[`${language}-${width}`];
    await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: reviewCaseId })}`);
    await expect(page.locator("#rs-solution")).toBeVisible();
    await expect(page.locator("#rs-reasoning")).toBeVisible();
    await expect(page.getByText("Synthetic Review Study context", { exact: true })).toBeVisible();
    await screenshot(page, info, "review-study-with-optional-course");
    await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.BRANCHING_PLAY, { caseId: manifest.draftCaseId })}`);
    await expect(page.getByRole("heading", { name: t("g5.common.caseForbiddenTitle"), exact: true })).toBeVisible();
    await screenshot(page, info, "draft-case-still-forbidden");
    await page.goto(`${manifest.frontendURL}${editorPath}`);
    // PrivateRoute renders ForbiddenPage inline at the requested URL; it does not redirect to /403.
    await expect(page.getByRole("heading", { name: t("states.forbidden.title"), exact: true })).toBeVisible();
    await expect(page).toHaveURL(`${manifest.frontendURL}${editorPath}`);
    await screenshot(page, info, "student-inline-403");
    await login(page, manifest, "LECTURER", language);
    const stats = await request.get(`${manifest.apiURL}/cases/${fixture.caseId}/statistics`, { headers });
    expect(stats.status()).toBe(200);
    const aggregate = (await stats.json()).data.branching;
    expect(aggregate).toMatchObject({ totalAttempts: 1, completedAttempts: 1 });
    expect(aggregate.outcomes.find((o: { nodeId: string }) => o.nodeId === fixture.terminalNodeId)).toMatchObject({ count: 1, percentage: 100 });
    await page.goto(`${manifest.frontendURL}${PATHS.LECTURER.STATISTICS}`);
    await page.getByRole("combobox", { name: t("g4.stats.filters.course"), exact: true }).selectOption(manifest.courseId);
    const statsResponse = page.waitForResponse(r => r.url().endsWith(`/cases/${fixture.caseId}/statistics`) && r.request().method() === "GET");
    await page.getByRole("combobox", { name: t("g4.stats.filters.case"), exact: true }).selectOption(fixture.caseId);
    expect((await statsResponse).status()).toBe(200);
    await expect(page.getByText(done.outcomeNode.situation, { exact: true }).first()).toBeVisible();
    await screenshot(page, info, "statistics");
    expect(jsErrors).toEqual([]);
  });
}
