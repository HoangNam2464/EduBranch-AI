import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { PATHS } from "../../src/routes/paths";

type Manifest = {
  isolated: true;
  environment: string;
  runId: string;
  round: number;
  frontendURL: string;
  apiURL: string;
  database: { host: string; port: number; name: string; user: string };
  lecturerEmail: string;
  courses: {
    empty: { id: string; code: string; name: string };
    unready: { id: string; code: string; name: string };
    mixed: { id: string; code: string; name: string; readyMaterialId: string; readyFilename: string; readyChunkId: string };
  };
};

const require = createRequire(import.meta.url);
const { Client } = require("../../../backend/node_modules/pg");

const env = (key: string): string => {
  const value = process.env[key];
  if (!value) throw new Error(`Required explicit ${key}; no demo/fallback target is permitted`);
  return value;
};

const copy = (language: string, key: string, vars?: Record<string, string | number>): string => {
  const values = JSON.parse(readFileSync(new URL(`../../src/locales/${language}.json`, import.meta.url), "utf8"));
  let text: string = key.split(".").reduce((value, part) => value[part], values);
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{{${k}}}`, String(v));
    }
  }
  return text;
};

async function saveShot(page: Page, info: TestInfo, filename: string) {
  const buffer = await page.screenshot({ fullPage: true });
  await info.attach(filename, { body: buffer, contentType: "image/png" });
  const pngDir = process.env.QA01_PNG_DIR;
  if (pngDir) {
    const outPath = join(pngDir, filename);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, buffer);
  }
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow on ${contextLabel}: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  ).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

async function loadAndVerifyManifest(): Promise<Manifest> {
  const manifest: Manifest = JSON.parse(readFileSync(env("QA01_MANIFEST"), "utf8"));
  expect(manifest.isolated).toBe(true);
  expect(manifest.environment).toMatch(/^RCV01/);
  expect(manifest.frontendURL).toBe(env("QA01_FRONTEND_URL"));
  expect(manifest.apiURL).toBe(env("QA01_API_URL"));
  expect(manifest.database.name).toBe(env("QA01_DATABASE"));
  expect(manifest.database.name).toMatch(/^rcv01_/);

  const db = new Client({
    host: manifest.database.host,
    port: manifest.database.port,
    database: manifest.database.name,
    user: manifest.database.user,
    password: env("QA01_PG_PASSWORD"),
    connectionTimeoutMillis: 5000,
  });
  try {
    await db.connect();
    const res = await db.query(
      "SELECT COUNT(*)::int AS count FROM document_chunks WHERE id = $1 AND material_id = $2",
      [manifest.courses.mixed.readyChunkId, manifest.courses.mixed.readyMaterialId],
    );
    expect(res.rows[0].count).toBe(1);
  } finally {
    await db.end();
  }
  return manifest;
}

let cachedAuthPayload: string | null = null;

async function loginLecturer(page: Page, manifest: Manifest, language: string) {
  await page.goto(`${manifest.frontendURL}${PATHS.AUTH.LOGIN}`);
  if (cachedAuthPayload) {
    await page.evaluate(
      ({ lang, auth }) => {
        localStorage.setItem("edubranch-lang", lang);
        localStorage.setItem("edubranch-auth", auth);
      },
      { lang: language, auth: cachedAuthPayload },
    );
    await page.goto(`${manifest.frontendURL}${PATHS.LECTURER.AI_STUDIO}`);
    await expect(page).toHaveURL(/\/lecturer/);
    return;
  }
  await page.evaluate((lang) => {
    localStorage.removeItem("edubranch-auth");
    localStorage.setItem("edubranch-lang", lang);
  }, language);
  await page.reload();
  await page.locator('input[type="email"]').fill(manifest.lecturerEmail);
  await page.locator('input[type="password"]').fill(env("QA01_LECTURER_PASSWORD"));
  const response = page.waitForResponse((r) => r.url() === `${manifest.apiURL}/auth/login` && r.request().method() === "POST");
  await page.locator('button[type="submit"]').click();
  expect((await response).status()).toBe(200);
  await expect(page).toHaveURL(/\/lecturer/);
  cachedAuthPayload = await page.evaluate(() => localStorage.getItem("edubranch-auth"));
}

async function protectApiTarget(page: Page, apiURL: string, errors: string[]) {
  await page.route("**/api/v1/**", async (route) => {
    if (!route.request().url().startsWith(`${apiURL}/`)) {
      errors.push(`Unexpected API origin: ${route.request().url()}`);
      await route.abort("blockedbyclient");
      return;
    }
    await route.continue();
  });
}

for (const language of ["vi", "en"] as const) {
  for (const width of [1024, 1280, 1440, 1920] as const) {
    test(`RCV-01 AI Studio source grounding & 03.2/03.3/03.4 flow (${language}, ${width}px)`, async ({ page }, info) => {
      test.setTimeout(90000);
      const manifest = await loadAndVerifyManifest();
      await page.setViewportSize({ width, height: 1024 });

      const jsErrors: string[] = [];
      page.on("pageerror", (error) => jsErrors.push(error.message));
      await protectApiTarget(page, manifest.apiURL, jsErrors);

      let generateRequests = 0;
      page.on("request", (req) => {
        if (req.method() === "POST" && req.url().endsWith("/cases/generate")) {
          generateRequests += 1;
        }
      });

      const t = (key: string, vars?: Record<string, string | number>) => copy(language, key, vars);
      const prefix = `r${manifest.round}/${language}-${width}`;

      await loginLecturer(page, manifest, language);

      // 1) 07.6 Step 1: Course & mode
      await page.goto(`${manifest.frontendURL}${PATHS.LECTURER.AI_STUDIO}`);
      const courseSelect = page.locator("select").first();
      await expect(courseSelect).toBeVisible();
      const nextBtn = page.getByRole("button", { name: t("g3.studio.next"), exact: true });
      await expect(nextBtn).toBeDisabled();
      await assertNoHorizontalOverflow(page, `${prefix}-07.6`);
      await saveShot(page, info, `${prefix}-07.6-step1.png`);

      // 2) 07.5 Step 2 — Empty course (0 materials)
      await courseSelect.selectOption(manifest.courses.empty.id);
      await expect(nextBtn).toBeEnabled();
      await nextBtn.click();

      const topicInput = page.locator("textarea").first();
      await expect(topicInput).toBeVisible();
      await topicInput.fill("Supply chain liquidity shock");
      await expect(page.getByText(t("g3.studio.materialsEmpty"))).toBeVisible();
      await expect(page.getByRole("link", { name: t("g3.list.manageMaterials") })).toBeVisible();
      await expect(nextBtn).toBeDisabled();
      await topicInput.press("Enter");
      expect(generateRequests).toBe(0);
      await assertNoHorizontalOverflow(page, `${prefix}-07.5-empty`);
      await saveShot(page, info, `${prefix}-07.5-empty.png`);

      // 3) 07.5 Step 2 — Unready materials only (PROCESSING + FAILED + COMPLETED chunkCount=0)
      await page.getByRole("button", { name: t("g3.studio.previous"), exact: true }).click();
      await courseSelect.selectOption(manifest.courses.unready.id);
      await nextBtn.click();
      await expect(page.getByText(t("g3.studio.materialNotReady"))).toBeVisible();
      await expect(page.getByText(t("g3.studio.materialFailed"))).toBeVisible();
      await expect(page.getByText(t("g3.studio.materialNoChunks"))).toBeVisible();
      await expect(page.getByText(t("g3.studio.materialsNeedReady"))).toBeVisible();
      await expect(nextBtn).toBeDisabled();
      const checkboxes = page.locator('input[type="checkbox"]');
      const cbCount = await checkboxes.count();
      expect(cbCount).toBe(3);
      for (let i = 0; i < cbCount; i += 1) {
        await expect(checkboxes.nth(i)).toBeDisabled();
      }
      expect(generateRequests).toBe(0);
      await assertNoHorizontalOverflow(page, `${prefix}-07.5-unready`);
      await saveShot(page, info, `${prefix}-07.5-unready.png`);

      // 4) 07.5 → 07.7 Mixed course: select the 1 ready material & confirm
      await page.getByRole("button", { name: t("g3.studio.previous"), exact: true }).click();
      await courseSelect.selectOption(manifest.courses.mixed.id);
      await nextBtn.click();
      await expect(page.getByText(manifest.courses.mixed.readyFilename)).toBeVisible();
      await expect(nextBtn).toBeDisabled();
      await page.getByRole("checkbox", { name: manifest.courses.mixed.readyFilename }).check();
      await expect(nextBtn).toBeEnabled();
      await assertNoHorizontalOverflow(page, `${prefix}-07.5-ready`);
      await saveShot(page, info, `${prefix}-07.5-ready.png`);

      await nextBtn.click();
      await expect(page.getByText(t("g3.studio.confirmTitle"))).toBeVisible();
      await expect(page.getByText(manifest.courses.mixed.readyFilename)).toBeVisible();
      await expect(page.getByText(t("g3.studio.after1"))).toBeVisible();
      const generateBtn = page.getByRole("button", { name: t("g3.studio.generate"), exact: true });
      await expect(generateBtn).toBeEnabled();
      await assertNoHorizontalOverflow(page, `${prefix}-07.7-confirm`);
      await saveShot(page, info, `${prefix}-07.7-confirm.png`);

      // 5) 03.2 GenerationDialog + 03.3 single-language 422 Toast (no English BE leak in VI)
      let release422!: () => void;
      const hold422 = new Promise<void>((resolve) => {
        release422 = resolve;
      });
      await page.route(
        `${manifest.apiURL}/cases/generate`,
        async (route) => {
          await hold422;
          await route.fulfill({
            status: 422,
            contentType: "application/json",
            body: JSON.stringify({
              statusCode: 422,
              message: "Insufficient indexed source context in selected teaching materials",
            }),
          });
        },
        { times: 1 },
      );

      await generateBtn.click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText(t("g3.generation.stepRetrieve", { count: 1 }))).toBeVisible();
      await expect(dialog.getByText(t("g3.generation.stepRetrieveNone"))).toHaveCount(0);
      await assertNoHorizontalOverflow(page, `${prefix}-03.2-dialog`);
      await saveShot(page, info, `${prefix}-03.2-dialog.png`);

      release422();
      await expect(dialog).toBeHidden();
      await expect(page.getByText(t("g3.generation.failedTitle"))).toBeVisible();
      await expect(page.getByText(t("g3.generation.failedInsufficientContext"))).toBeVisible();
      // Ensure raw English backend text never leaks into Vietnamese toast
      await expect(page.getByText("Insufficient indexed source context")).toHaveCount(0);
      await assertNoHorizontalOverflow(page, `${prefix}-03.3-toast-422`);
      await saveShot(page, info, `${prefix}-03.3-toast-422.png`);

      // 6) Full real Backend + real PG16 grounded generation -> 03.4 DRAFT editor
      await page.getByRole("link", { name: t("g3.list.create") }).or(page.getByRole("button", { name: t("g3.list.create") })).first().click();
      await expect(page).toHaveURL(/\/lecturer\/ai-studio/);
      const courseSelect2 = page.locator("select").first();
      await expect(courseSelect2).toBeVisible();
      await courseSelect2.selectOption(manifest.courses.mixed.id);
      await page.getByRole("button", { name: t("g3.studio.next"), exact: true }).click();
      await page.locator("textarea").first().fill(`Grounded case (${language}-${width}-r${manifest.round})`);
      await page.getByRole("checkbox", { name: manifest.courses.mixed.readyFilename }).check();
      await page.getByRole("button", { name: t("g3.studio.next"), exact: true }).click();

      const genRespPromise = page.waitForResponse(
        (r) => r.url() === `${manifest.apiURL}/cases/generate` && r.request().method() === "POST",
      );
      await page.getByRole("button", { name: t("g3.studio.generate"), exact: true }).click();
      const genResp = await genRespPromise;
      expect(genResp.status()).toBe(201);
      const createdBody = await genResp.json();
      expect(createdBody.data.status).toBe("DRAFT");
      expect(Array.isArray(createdBody.data.nodes)).toBe(true);
      expect(createdBody.data.nodes.length).toBeGreaterThanOrEqual(3);
      expect(createdBody.data.nodes.some((n: { is_terminal?: boolean; options?: unknown[] }) => n.is_terminal === true && (n.options?.length ?? 0) === 0)).toBe(true);

      await expect(page).toHaveURL(/\/lecturer\/cases\/[0-9a-f-]+\/review/i);
      await expect(page.getByRole("main")).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-03.4-draft`);
      await saveShot(page, info, `${prefix}-03.4-draft.png`);

      expect(jsErrors).toEqual([]);
    });
  }
}
