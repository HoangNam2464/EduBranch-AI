import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { PATHS, buildPath } from "../../src/routes/paths";

type BranchingCellTarget = {
  caseId: string;
  attemptId: string;
};

type Rcv04Manifest = {
  isolated: true;
  environment: string;
  runId: string;
  frontendURL: string;
  apiURL: string;
  database: { host: string; port: number; name: string; user: string };
  lecturerEmail: string;
  studentAEmail: string;
  studentBEmail: string;
  courseId: string;
  reviewCaseB: { id: string; submissionIdA: string; feedbackMarkerB: string };
  reviewCaseUnpublished: {
    id: string;
    submissionIdA: string;
    secretMarker: string;
    feedbackMarker: string;
  };
  /** One dedicated fresh Branching target per (round x language x width) cell: r{1|2|3}:{vi|en}:{1024|1280|1440|1920} */
  branchingCells: Record<string, BranchingCellTarget>;
};

const require = createRequire(import.meta.url);
const { Client } = require("../../../backend/node_modules/pg");

const LANGUAGES = ["vi", "en"] as const;
const WIDTHS = [1024, 1280, 1440, 1920] as const;
const EXPECTED_ROUNDS = Number(process.env.RCV04_EXPECTED_ROUNDS ?? "3");
const RAW_KEY_PATTERN = /\b(?:g3|g4|g5|caseReview|nav\.student|nav\.lecturer|states)\.[A-Za-z0-9_.]+\b/;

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
  const pngDir = env("RCV04_PNG_DIR");
  const outPath = join(pngDir, filename);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, buffer);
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

async function assertNoRawI18nKeys(page: Page, contextLabel: string) {
  const visibleText = await page.locator("body").innerText();
  expect(visibleText, `Raw i18n key detected on ${contextLabel}`).not.toMatch(RAW_KEY_PATTERN);
}

async function assertReviewStudyCtaGeometry(page: Page, contextLabel: string) {
  const cta = page.getByTestId("review-study-challenge-cta");
  const badge = page.getByTestId("review-study-challenge-badge");
  const caption = page.getByTestId("review-study-challenge-caption");
  const button = page.getByTestId("review-study-open-challenge");

  await expect(cta).toBeVisible();
  await expect(badge).toBeVisible();
  await expect(caption).toBeVisible();
  await expect(button).toBeVisible();

  const metrics = await page.evaluate(() => {
    const get = (id: string) => document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;
    const ctaEl = get("review-study-challenge-cta")!;
    const badgeEl = get("review-study-challenge-badge")!;
    const captionEl = get("review-study-challenge-caption")!;
    const btnEl = get("review-study-open-challenge")!;
    const iconEl = btnEl.querySelector("svg") as SVGElement | null;
    const labelEl = btnEl.querySelector("span") as HTMLElement | null;

    const toBox = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const captionStyle = window.getComputedStyle(captionEl);
    const ctaStyle = window.getComputedStyle(ctaEl);
    const lineHeight = parseFloat(captionStyle.lineHeight) || 16;

    return {
      cta: toBox(ctaEl),
      ctaBorderRadius: ctaStyle.borderRadius,
      badge: toBox(badgeEl),
      caption: toBox(captionEl),
      captionLineHeight: lineHeight,
      captionScrollWidth: captionEl.scrollWidth,
      captionClientWidth: captionEl.clientWidth,
      button: toBox(btnEl),
      icon: iconEl ? toBox(iconEl) : null,
      label: labelEl ? toBox(labelEl) : null,
    };
  });

  const overlap = (
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number },
  ) => !(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5);

  // R04-QG3-L01: DS inset radius token rounded-eb-md (8px)
  expect(metrics.ctaBorderRadius, `${contextLabel}: CTA inset radius must use rounded-eb-md (8px)`).toBe("8px");

  // R04-QG3-H01: caption never collapses to 0px or word-by-word column
  expect(metrics.caption.width, `${contextLabel}: caption width collapsed (${metrics.caption.width}px)`).toBeGreaterThanOrEqual(200);
  expect(
    metrics.caption.height,
    `${contextLabel}: caption wrapped excessively (${metrics.caption.height}px vs lineHeight=${metrics.captionLineHeight}px)`,
  ).toBeLessThanOrEqual(metrics.captionLineHeight * 4 + 4);
  expect(
    metrics.captionScrollWidth,
    `${contextLabel}: caption clipped horizontally (${metrics.captionScrollWidth} > ${metrics.captionClientWidth})`,
  ).toBeLessThanOrEqual(metrics.captionClientWidth + 1);

  // Button height, width & icon-text axis alignment
  expect(metrics.button.height, `${contextLabel}: button height outside DS sm scale`).toBeGreaterThanOrEqual(30);
  expect(metrics.button.height, `${contextLabel}: button wrapped to multi-line`).toBeLessThanOrEqual(40);
  expect(metrics.button.width, `${contextLabel}: button too narrow`).toBeGreaterThanOrEqual(80);
  expect(metrics.icon, `${contextLabel}: CTA button missing leading icon`).not.toBeNull();
  expect(metrics.label, `${contextLabel}: CTA button missing label span`).not.toBeNull();
  if (metrics.icon && metrics.label) {
    const iconCenterY = (metrics.icon.top + metrics.icon.bottom) / 2;
    const labelCenterY = (metrics.label.top + metrics.label.bottom) / 2;
    expect(
      Math.abs(iconCenterY - labelCenterY),
      `${contextLabel}: icon and label vertical misalignment (${iconCenterY} vs ${labelCenterY})`,
    ).toBeLessThanOrEqual(2.5);
  }

  // Zero overlaps and zero clipping outside CTA container
  expect(overlap(metrics.badge, metrics.caption), `${contextLabel}: badge overlaps caption`).toBe(false);
  expect(overlap(metrics.caption, metrics.button), `${contextLabel}: caption overlaps button`).toBe(false);
  expect(overlap(metrics.badge, metrics.button), `${contextLabel}: badge overlaps button`).toBe(false);

  for (const [name, box] of [
    ["badge", metrics.badge],
    ["caption", metrics.caption],
    ["button", metrics.button],
  ] as const) {
    expect(box.left, `${contextLabel}: ${name} clipped left`).toBeGreaterThanOrEqual(metrics.cta.left - 1);
    expect(box.right, `${contextLabel}: ${name} clipped right`).toBeLessThanOrEqual(metrics.cta.right + 1);
    expect(box.top, `${contextLabel}: ${name} clipped top`).toBeGreaterThanOrEqual(metrics.cta.top - 1);
    expect(box.bottom, `${contextLabel}: ${name} clipped bottom`).toBeLessThanOrEqual(metrics.cta.bottom + 1);
  }
}

async function loadAndVerifyManifest(): Promise<Rcv04Manifest> {
  if (!Number.isInteger(EXPECTED_ROUNDS) || EXPECTED_ROUNDS < 3) {
    throw new Error(`RCV04_EXPECTED_ROUNDS must be >= 3 to cover full 4x2x3 matrix, got ${EXPECTED_ROUNDS}`);
  }
  const manifest: Rcv04Manifest = JSON.parse(readFileSync(env("RCV04_MANIFEST"), "utf8"));
  expect(manifest.isolated).toBe(true);
  expect(manifest.environment).toMatch(/^RCV04/);
  expect(manifest.frontendURL).toBe(env("RCV04_FRONTEND_URL"));
  expect(manifest.apiURL).toBe(env("RCV04_API_URL"));
  expect(manifest.database.name).toBe(env("RCV04_DATABASE"));
  expect(manifest.database.name).toMatch(/^rcv04_/);

  // Verify all 24 (round x language x width) cells have distinct fresh Branching fixtures
  const requiredCellKeys: string[] = [];
  for (let r = 1; r <= EXPECTED_ROUNDS; r += 1) {
    for (const lang of LANGUAGES) {
      for (const w of WIDTHS) {
        requiredCellKeys.push(`r${r}:${lang}:${w}`);
      }
    }
  }
  const seenAttemptIds = new Set<string>();
  for (const cellKey of requiredCellKeys) {
    const cell = manifest.branchingCells?.[cellKey];
    if (!cell?.caseId || !cell?.attemptId) {
      throw new Error(`Missing explicit isolated branchingCells entry for matrix cell "${cellKey}"`);
    }
    if (seenAttemptIds.has(cell.attemptId)) {
      throw new Error(`Duplicate branching attemptId across cells (${cellKey}); each cell requires an uncompleted/fresh Challenge target`);
    }
    seenAttemptIds.add(cell.attemptId);
  }

  const db = new Client({
    host: manifest.database.host,
    port: manifest.database.port,
    database: manifest.database.name,
    user: manifest.database.user,
    password: env("RCV04_PG_PASSWORD"),
    connectionTimeoutMillis: 5000,
  });
  try {
    await db.connect();
    const courseRes = await db.query("SELECT COUNT(*)::int AS count FROM courses WHERE id = $1", [manifest.courseId]);
    expect(courseRes.rows[0].count).toBe(1);
    const cellAttemptRes = await db.query(
      "SELECT COUNT(*)::int AS count FROM branching_attempts WHERE id = ANY($1::uuid[]) AND is_completed = TRUE",
      [Array.from(seenAttemptIds)],
    );
    expect(cellAttemptRes.rows[0].count).toBe(requiredCellKeys.length);
  } finally {
    await db.end();
  }
  return manifest;
}

async function loginAs(page: Page, manifest: Rcv04Manifest, email: string, password: string, language: string) {
  await page.goto(`${manifest.frontendURL}${PATHS.AUTH.LOGIN}`);
  await page.evaluate((lang) => {
    localStorage.removeItem("edubranch-auth");
    localStorage.setItem("edubranch-lang", lang);
  }, language);
  await page.reload();
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  const resp = page.waitForResponse((r) => r.url() === `${manifest.apiURL}/auth/login` && r.request().method() === "POST");
  await page.locator('button[type="submit"]').click();
  expect((await resp).status()).toBe(200);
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

for (const language of LANGUAGES) {
  for (const width of WIDTHS) {
    test(`RCV-04 Review Study Lifecycle, 06.3 Guard & Dual-Mode Dedicated Challenge (${language}, ${width}px)`, async ({ page }, info) => {
      test.setTimeout(240000);
      expect(info.repeatEachIndex).toBeLessThan(EXPECTED_ROUNDS);
      const manifest = await loadAndVerifyManifest();
      await page.setViewportSize({ width, height: 1024 });

      type ExpectedHttpRule = { status: number; urlPattern: RegExp };
      const runtimeErrors: string[] = [];
      const feedbackGets: string[] = [];
      const reflectionPosts: string[] = [];
      let expectedHttpRules: ExpectedHttpRule[] = [];

      const withExpectedHttp = async <T,>(rules: ExpectedHttpRule[], fn: () => Promise<T>): Promise<T> => {
        expectedHttpRules = rules;
        try {
          const result = await fn();
          await page.waitForLoadState("networkidle").catch(() => undefined);
          return result;
        } finally {
          expectedHttpRules = [];
        }
      };

      page.on("pageerror", (error) => runtimeErrors.push(`pageerror: ${error.message}`));
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          const text = msg.text();
          const statusMatch = /^Failed to load resource: the server responded with a status of (\d{3})\b/.exec(text);
          if (statusMatch) {
            const status = Number(statusMatch[1]);
            const locUrl = msg.location()?.url ?? "";
            const allowed = expectedHttpRules.some(
              (rule) => rule.status === status && (!locUrl || rule.urlPattern.test(locUrl)),
            );
            if (allowed) {
              return;
            }
          }
          runtimeErrors.push(`console.error: ${text} (at ${msg.location()?.url ?? "unknown"})`);
        }
      });
      page.on("response", (resp) => {
        if (!resp.url().startsWith(`${manifest.apiURL}/`)) return;
        if (resp.status() >= 400) {
          const allowed = expectedHttpRules.some(
            (rule) => rule.status === resp.status() && rule.urlPattern.test(resp.url()),
          );
          if (!allowed) {
            runtimeErrors.push(`unexpected HTTP ${resp.status()} on ${resp.request().method()} ${resp.url()}`);
          }
        }
      });
      page.on("request", (req) => {
        const url = req.url();
        if (req.method() === "GET" && /\/review-study\/submissions\/[^/]+\/feedback$/.test(url)) {
          feedbackGets.push(url);
        }
        if (req.method() === "POST" && /\/review-study\/submissions\/[^/]+\/reflection$/.test(url)) {
          reflectionPosts.push(url);
        }
      });
      await protectApiTarget(page, manifest.apiURL, runtimeErrors);

      const resetNegativeTrackers = () => {
        feedbackGets.length = 0;
        reflectionPosts.length = 0;
      };

      const t = (key: string, vars?: Record<string, string | number>) => copy(language, key, vars);
      const roundIdx = info.repeatEachIndex + 1;
      const cellKey = `r${roundIdx}:${language}:${width}`;
      const branchingCell = manifest.branchingCells[cellKey];
      const prefix = `r${roundIdx}/${language}-${width}`;

      // 1) Lecturer 07.6 manual REVIEW_STUDY creation (OptionCard C enabled, B disabled, AiDraftNote hidden)
      await loginAs(page, manifest, manifest.lecturerEmail, env("RCV04_LECTURER_PASSWORD"), language);
      await page.goto(`${manifest.frontendURL}${PATHS.LECTURER.AI_STUDIO}`);
      await expect(page.getByText(t("g3.studio.modeManual"))).toBeVisible();
      await page.locator("select").first().selectOption(manifest.courseId);
      await page.getByText(t("g3.studio.modeManual")).click();
      await expect(page.getByText(t("g3.aiDraft"))).toHaveCount(0);
      await expect(page.getByText(t("g3.studio.configMode"), { exact: true })).toBeVisible();
      await expect(page.getByText(t("g3.mode.REVIEW_STUDY"), { exact: true }).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-07.6-manual`);
      await assertNoRawI18nKeys(page, `${prefix}-07.6-manual`);
      await saveShot(page, info, `${prefix}-07.6-manual.png`);

      const manualTitle = `RCV04 Manual Case (${language}-${width}-r${roundIdx})`;
      await page.getByLabel(t("caseReview.review.title")).fill(manualTitle);
      const createDraft = page.getByRole("button", { name: t("g3.studio.createDraft"), exact: true });
      await expect(createDraft).toBeEnabled();
      const createRespPromise = page.waitForResponse((r) => r.url() === `${manifest.apiURL}/cases` && r.request().method() === "POST", { timeout: 15000 });
      await createDraft.click();
      expect((await createRespPromise).status()).toBe(201);
      await expect(page).toHaveURL(/\/lecturer\/cases\/[0-9a-f-]+\/review/i);
      const createdCaseId = page.url().match(/\/cases\/([0-9a-f-]+)\/review/i)![1];

      // 2) 03.5 Editor & Lifecycle: edit contextText/problemText and transition DRAFT -> REVIEWED -> APPROVED -> PUBLISHED
      const contextArea = page.locator("textarea").nth(0);
      const problemArea = page.locator("textarea").nth(1);
      await expect(contextArea).toBeEditable();
      await expect(problemArea).toBeEditable();
      await contextArea.fill(`Context for ${manualTitle}`);
      await problemArea.fill(`Problem for ${manualTitle}`);
      await assertNoHorizontalOverflow(page, `${prefix}-03.5-edit`);
      await assertNoRawI18nKeys(page, `${prefix}-03.5-edit`);
      await saveShot(page, info, `${prefix}-03.5-edit.png`);

      await page.getByRole("button", { name: t("caseReview.bar.saveAndReview"), exact: true }).click();
      await expect(page.getByRole("button", { name: t("caseReview.bar.approve"), exact: true })).toBeEnabled();
      await page.getByRole("button", { name: t("caseReview.bar.approve"), exact: true }).click();
      await page.getByRole("button", { name: t("caseReview.bar.publishForStudents"), exact: true }).click();
      await page.getByRole("button", { name: t("caseReview.publishModal.confirm"), exact: true }).click();
      await expect(page.getByRole("button", { name: t("caseReview.bar.copyLink"), exact: true })).toBeVisible();
      await expect(page.getByText(t("caseReview.status.PUBLISHED"), { exact: true }).first()).toBeVisible();

      // 3) Student 06.1 -> 06.2: submit with empty studentAnalysis (D4-13 -> A)
      await loginAs(page, manifest, manifest.studentAEmail, env("RCV04_STUDENT_PASSWORD"), language);
      await withExpectedHttp(
        [{ status: 404, urlPattern: new RegExp(`/cases/${createdCaseId}/review-study/submissions/me$`) }],
        async () => {
          await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: createdCaseId })}`);
          await expect(page.locator("#rs-solution")).toBeVisible();
        },
      );
      await page.locator("#rs-solution").fill(`Solution A marker for ${createdCaseId}`);
      await page.locator("#rs-reasoning").fill(`Reasoning A marker for ${createdCaseId}`);
      await assertNoHorizontalOverflow(page, `${prefix}-06.1-form`);
      await assertNoRawI18nKeys(page, `${prefix}-06.1-form`);
      await saveShot(page, info, `${prefix}-06.1-form.png`);

      const subPromise = page.waitForResponse(
        (r) => r.url() === `${manifest.apiURL}/cases/${createdCaseId}/review-study/submit` && r.request().method() === "POST",
      );
      await page.getByRole("button", { name: t("g5.reviewStudy.submit") }).click();
      const subResp = await subPromise;
      expect(subResp.status()).toBe(201);
      const subBody = await subResp.json();
      const createdSubId = subBody.data.id;

      const statusBanner = page.getByTestId("review-study-status-banner");
      const statusBadge = statusBanner.getByTestId("review-study-status-badge");
      const statusNotice = page.getByTestId("review-study-status-notice");
      await expect(statusBanner).toBeVisible();
      await expect(statusBadge).toHaveText(t("g5.reviewStudy.submittedBadge"));
      await expect(statusNotice).toHaveText(t("g5.reviewStudy.submittedNotice"));
      await expect(page.getByRole("link", { name: t("nav.studentReview.feedback") })).toBeVisible();
      await expect(page.getByRole("button", { name: t("g4.queue.actions.viewFeedback") })).toBeVisible();
      await assertReviewStudyCtaGeometry(page, `${prefix}-06.2-submitted`);
      await assertNoHorizontalOverflow(page, `${prefix}-06.2-submitted`);
      await assertNoRawI18nKeys(page, `${prefix}-06.2-submitted`);
      await saveShot(page, info, `${prefix}-06.2-submitted.png`);

      // 4) Lecturer 04.1 → 04.2b: filter, open the exact submission, send and restore the queue.
      await loginAs(page, manifest, manifest.lecturerEmail, env("RCV04_LECTURER_PASSWORD"), language);
      await page.goto(`${manifest.frontendURL}${PATHS.LECTURER.FEEDBACK}`);
      await page.getByLabel(t("g4.queue.modeFilter")).selectOption("BRANCHING_STUDY");
      await expect(page.getByText(manualTitle)).toHaveCount(0);
      await page.getByLabel(t("g4.queue.modeFilter")).selectOption("REVIEW_STUDY");
      await page.getByLabel(t("g4.queue.statusFilter")).selectOption("PENDING");
      await page.getByLabel(t("g4.queue.searchLabel")).fill(manualTitle);
      const matchingQueueRow = page.getByRole("row").filter({ hasText: manualTitle });
      await expect(matchingQueueRow).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-04.1-queue`);
      await assertNoRawI18nKeys(page, `${prefix}-04.1-queue`);
      await saveShot(page, info, `${prefix}-04.1-queue.png`);

      await matchingQueueRow.getByRole("button").click();
      await expect(page).toHaveURL(`${manifest.frontendURL}${buildPath(PATHS.LECTURER.FEEDBACK_DETAIL, { submissionId: createdSubId })}`);
      await page.getByLabel(t("g4.detail.feedbackLabel")).fill(`FEEDBACK-MARKER-${createdCaseId}`);
      const fbPostPromise = page.waitForResponse(
        (r) => r.url() === `${manifest.apiURL}/lecturer-feedback` && r.request().method() === "POST",
      );
      await page.getByRole("button", { name: t("g4.detail.sendFeedback"), exact: true }).click();
      expect((await fbPostPromise).status()).toBe(201);
      await expect(page.getByText(t("g4.queue.inspector.feedbackSuccess"))).toBeVisible();
      await expect(page.getByText(t("g4.queue.badges.reviewed"), { exact: true }).filter({ visible: true }).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-04.2b-reviewed`);
      await assertNoRawI18nKeys(page, `${prefix}-04.2b-reviewed`);
      await saveShot(page, info, `${prefix}-04.2b-reviewed.png`);
      await page.getByRole("button", { name: t("g4.detail.backToQueue"), exact: true }).click();
      await expect(page.getByLabel(t("g4.queue.searchLabel"))).toHaveValue(manualTitle);
      await expect(page.getByLabel(t("g4.queue.modeFilter"))).toHaveValue("REVIEW_STUDY");
      await expect(page.getByLabel(t("g4.queue.statusFilter"))).toHaveValue("PENDING");
      await expect(matchingQueueRow).toHaveCount(0);
      await expect(page.getByLabel(t("g4.queue.statusFilter"))).toBeFocused();

      // 5) 06.2 badge & notice update to REVIEWED -> 06.3 real feedback view & reflection POST -> REFLECTED on 06.3 & 06.2
      await loginAs(page, manifest, manifest.studentAEmail, env("RCV04_STUDENT_PASSWORD"), language);
      await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: createdCaseId })}`);
      await expect(statusBanner).toBeVisible();
      await expect(statusBadge).toHaveText(t("g5.feedback.reviewedBadge"));
      await expect(statusNotice).toHaveText(t("g5.feedback.reflectionDescription"));
      await expect(statusBanner).not.toContainText(t("g5.reviewStudy.submittedNotice"));
      await assertReviewStudyCtaGeometry(page, `${prefix}-06.2-reviewed`);
      await assertNoHorizontalOverflow(page, `${prefix}-06.2-reviewed`);
      await assertNoRawI18nKeys(page, `${prefix}-06.2-reviewed`);
      await saveShot(page, info, `${prefix}-06.2-reviewed.png`);

      await page.getByRole("button", { name: t("g4.queue.actions.viewFeedback") }).click();
      await expect(page).toHaveURL(
        `${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, {
          caseId: createdCaseId,
          submissionId: createdSubId,
        })}`,
      );
      await expect(page.getByText(`FEEDBACK-MARKER-${createdCaseId}`)).toBeVisible();
      await expect(page.getByText(t("g5.feedback.reviewedBadge"), { exact: true }).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-06.3-reviewed`);
      await assertNoRawI18nKeys(page, `${prefix}-06.3-reviewed`);
      await saveShot(page, info, `${prefix}-06.3-reviewed.png`);

      // Sincere browser reflection POST -> REFLECTED state on 06.3 and 06.2
      await page
        .getByPlaceholder(t("g5.feedback.reflectionPlaceholder"))
        .fill(`Reflection marker after qualitative feedback (${language}-${width}-r${roundIdx}).`);
      const reflectPromise = page.waitForResponse(
        (r) =>
          r.url() === `${manifest.apiURL}/review-study/submissions/${createdSubId}/reflection` &&
          r.request().method() === "POST",
      );
      await page.getByRole("button", { name: t("g5.feedback.submitReflection"), exact: true }).click();
      expect((await reflectPromise).status()).toBe(200);
      await expect(page.getByText(t("g5.feedback.reflectedBadge"), { exact: true }).first()).toBeVisible();
      await expect(page.getByText(t("g5.feedback.reflectionSubmittedNotice"))).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-06.3-reflected`);
      await assertNoRawI18nKeys(page, `${prefix}-06.3-reflected`);
      await saveShot(page, info, `${prefix}-06.3-reflected.png`);

      await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: createdCaseId })}`);
      await expect(statusBanner).toBeVisible();
      await expect(statusBadge).toHaveText(t("g5.feedback.reflectedBadge"));
      await expect(statusNotice).toHaveText(t("g5.feedback.reflectionSubmittedNotice"));
      await expect(statusBanner).not.toContainText(t("g5.reviewStudy.submittedNotice"));
      await assertReviewStudyCtaGeometry(page, `${prefix}-06.2-reflected`);
      await assertNoHorizontalOverflow(page, `${prefix}-06.2-reflected`);
      await assertNoRawI18nKeys(page, `${prefix}-06.2-reflected`);
      await saveShot(page, info, `${prefix}-06.2-reflected.png`);

      // 6) Quickstart §7 Negative & Stale-Route 06.3 Matrix (assert zero leaked GET feedback / POST reflection writes)
      // 6a) In-app SPA route switch from valid 06.3 to wrong-case submission (stale-state invalidation without page reload)
      await page.goto(
        `${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, {
          caseId: createdCaseId,
          submissionId: createdSubId,
        })}`,
      );
      await expect(page.getByText(`FEEDBACK-MARKER-${createdCaseId}`)).toBeVisible();
      resetNegativeTrackers();
      const mismatchedUrl = buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, {
        caseId: createdCaseId,
        submissionId: manifest.reviewCaseB.submissionIdA,
      });
      await page.evaluate((nextPath) => {
        window.history.pushState({}, "", nextPath);
        window.dispatchEvent(new PopStateEvent("popstate"));
      }, mismatchedUrl);
      await expect(
        page.getByText(t("g5.feedback.notFoundTitle")).or(page.getByText(t("g5.feedback.unauthorizedTitle"))),
      ).toBeVisible();
      await expect(page.getByText(`FEEDBACK-MARKER-${createdCaseId}`)).toHaveCount(0);
      await expect(page.getByText(manifest.reviewCaseB.feedbackMarkerB)).toHaveCount(0);
      await expect(page.getByPlaceholder(t("g5.feedback.reflectionPlaceholder"))).toHaveCount(0);
      expect(feedbackGets.filter((u) => u.includes(manifest.reviewCaseB.submissionIdA))).toEqual([]);
      expect(reflectionPosts).toEqual([]);
      await assertNoHorizontalOverflow(page, `${prefix}-06.3-stale-switch`);
      await assertNoRawI18nKeys(page, `${prefix}-06.3-stale-switch`);
      await saveShot(page, info, `${prefix}-06.3-stale-switch.png`);

      // 6b) Direct URL: same owner, valid submission B under Case A URL
      resetNegativeTrackers();
      await page.goto(`${manifest.frontendURL}${mismatchedUrl}`);
      await expect(
        page.getByText(t("g5.feedback.notFoundTitle")).or(page.getByText(t("g5.feedback.unauthorizedTitle"))),
      ).toBeVisible();
      await expect(page.getByText(manifest.reviewCaseB.feedbackMarkerB)).toHaveCount(0);
      await expect(page.getByPlaceholder(t("g5.feedback.reflectionPlaceholder"))).toHaveCount(0);
      expect(feedbackGets.filter((u) => u.includes(manifest.reviewCaseB.submissionIdA))).toEqual([]);
      expect(reflectionPosts).toEqual([]);

      // 6c) Direct URL: unpublished Case C URL with valid published submission B (INV-01 case rejection)
      resetNegativeTrackers();
      await withExpectedHttp(
        [
          { status: 404, urlPattern: new RegExp(`/cases/${manifest.reviewCaseUnpublished.id}$`) },
          { status: 403, urlPattern: new RegExp(`/cases/${manifest.reviewCaseUnpublished.id}$`) },
        ],
        async () => {
          await page.goto(
            `${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, {
              caseId: manifest.reviewCaseUnpublished.id,
              submissionId: manifest.reviewCaseB.submissionIdA,
            })}`,
          );
          await expect(
            page.getByText(t("g5.feedback.notFoundTitle")).or(page.getByText(t("g5.feedback.unauthorizedTitle"))),
          ).toBeVisible();
        },
      );
      await expect(page.getByText(manifest.reviewCaseUnpublished.secretMarker)).toHaveCount(0);
      await expect(page.getByText(manifest.reviewCaseB.feedbackMarkerB)).toHaveCount(0);
      await expect(page.getByPlaceholder(t("g5.feedback.reflectionPlaceholder"))).toHaveCount(0);
      expect(feedbackGets.filter((u) => u.includes(manifest.reviewCaseB.submissionIdA))).toEqual([]);
      expect(reflectionPosts).toEqual([]);

      // 6d) Direct URL: unpublished Case C actual submission (INV-01 submission rejection + no leaked secret/feedback)
      resetNegativeTrackers();
      await withExpectedHttp(
        [
          { status: 404, urlPattern: new RegExp(`/cases/${manifest.reviewCaseUnpublished.id}$`) },
          { status: 403, urlPattern: new RegExp(`/cases/${manifest.reviewCaseUnpublished.id}$`) },
          { status: 404, urlPattern: new RegExp(`/review-study/submissions/${manifest.reviewCaseUnpublished.submissionIdA}$`) },
        ],
        async () => {
          await page.goto(
            `${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, {
              caseId: manifest.reviewCaseUnpublished.id,
              submissionId: manifest.reviewCaseUnpublished.submissionIdA,
            })}`,
          );
          await expect(
            page.getByText(t("g5.feedback.notFoundTitle")).or(page.getByText(t("g5.feedback.unauthorizedTitle"))),
          ).toBeVisible();
        },
      );
      await expect(page.getByText(manifest.reviewCaseUnpublished.secretMarker)).toHaveCount(0);
      await expect(page.getByText(manifest.reviewCaseUnpublished.feedbackMarker)).toHaveCount(0);
      await expect(page.getByPlaceholder(t("g5.feedback.reflectionPlaceholder"))).toHaveCount(0);
      expect(feedbackGets.filter((u) => u.includes(manifest.reviewCaseUnpublished.submissionIdA))).toEqual([]);
      expect(reflectionPosts).toEqual([]);
      await assertNoHorizontalOverflow(page, `${prefix}-06.3-unpublished`);
      await assertNoRawI18nKeys(page, `${prefix}-06.3-unpublished`);
      await saveShot(page, info, `${prefix}-06.3-unpublished.png`);

      // 6e) Direct URL: wrong owner student B on published Case A submission
      await loginAs(page, manifest, manifest.studentBEmail, env("RCV04_STUDENT_PASSWORD"), language);
      resetNegativeTrackers();
      await withExpectedHttp(
        [
          { status: 403, urlPattern: new RegExp(`/review-study/submissions/${createdSubId}$`) },
          { status: 403, urlPattern: new RegExp(`/courses/${manifest.courseId}$`) },
        ],
        async () => {
          await page.goto(
            `${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_FEEDBACK, {
              caseId: createdCaseId,
              submissionId: createdSubId,
            })}`,
          );
          await expect(page.getByText(t("g5.feedback.unauthorizedTitle"))).toBeVisible();
        },
      );
      await expect(page.getByText(`FEEDBACK-MARKER-${createdCaseId}`)).toHaveCount(0);
      await expect(page.getByPlaceholder(t("g5.feedback.reflectionPlaceholder"))).toHaveCount(0);
      expect(feedbackGets.filter((u) => u.includes(createdSubId))).toEqual([]);
      expect(reflectionPosts).toEqual([]);
      await assertNoHorizontalOverflow(page, `${prefix}-06.3-unauthorized`);
      await assertNoRawI18nKeys(page, `${prefix}-06.3-unauthorized`);
      await saveShot(page, info, `${prefix}-06.3-unauthorized.png`);

      // 7) Dedicated Challenge Page from 06.2 (502 error/retry, keyboard focus, Round 1 -> Round 2) & fresh per-cell Branching 05.4 (readiness + Early Skip + Back)
      await loginAs(page, manifest, manifest.studentAEmail, env("RCV04_STUDENT_PASSWORD"), language);
      await page.goto(`${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: createdCaseId })}`);
      const openChallengeBtn = page.getByTestId("review-study-open-challenge");
      await expect(openChallengeBtn).toBeVisible();

      // 7a) Controlled 502 on 06.2 challenge launch stays on 06.2 and shows localized error
      await withExpectedHttp(
        [{ status: 502, urlPattern: /\/challenge-support\/sessions$/ }],
        async () => {
          let interceptedLaunch = false;
          await page.route(`${manifest.apiURL}/challenge-support/sessions`, async (route) => {
            if (!interceptedLaunch && route.request().method() === "POST") {
              interceptedLaunch = true;
              await route.fulfill({
                status: 502,
                contentType: "application/json",
                body: JSON.stringify({
                  statusCode: 502,
                  code: "AI_SERVICE_UNAVAILABLE",
                  message: "Simulated launch outage",
                }),
              });
              return;
            }
            await route.continue();
          });
          await openChallengeBtn.click();
          await expect(page.getByRole("alert").filter({ hasText: t("g5.challenge.errors.aiUnavailable") })).toBeVisible();
          await expect(page).toHaveURL(
            `${manifest.frontendURL}${buildPath(PATHS.STUDENT.REVIEW_STUDY, { caseId: createdCaseId })}`,
          );
          await assertNoHorizontalOverflow(page, `${prefix}-06.2-challenge-error`);
          await assertNoRawI18nKeys(page, `${prefix}-06.2-challenge-error`);
          await saveShot(page, info, `${prefix}-06.2-challenge-error.png`);
          await page.unroute(`${manifest.apiURL}/challenge-support/sessions`);
        },
      );

      // 7b) Keyboard activation of CTA button navigates cleanly to Dedicated Challenge Page
      await openChallengeBtn.focus();
      await expect(openChallengeBtn).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`/student/cases/${createdCaseId}/challenge/[0-9a-f-]+`, "i"));
      await expect(page.getByText(t("g5.challenge.description"))).toBeVisible();
      await expect(page.getByText(t("g5.reviewStudy.problem")).first()).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-challenge-r1-review`);
      await assertNoRawI18nKeys(page, `${prefix}-challenge-r1-review`);
      await saveShot(page, info, `${prefix}-challenge-r1-review.png`);

      // 7c) Controlled 502 on Round 2 reply -> Error + Retry state -> keyboard Retry succeeds to Round 2
      const replyBox = page.locator("textarea").first();
      await replyBox.fill(`Student defense reply (${language}-${width}-r${roundIdx}).`);
      const sendBtn = page.getByRole("button", { name: t("g5.challenge.send", { round: 1 }) });
      const repliesUrlPattern = /\/challenge-support\/sessions\/[^/]+\/replies$/;
      await withExpectedHttp([{ status: 502, urlPattern: repliesUrlPattern }], async () => {
        let interceptedReply = false;
        await page.route("**/api/v1/challenge-support/sessions/*/replies", async (route) => {
          if (!interceptedReply && route.request().method() === "POST") {
            interceptedReply = true;
            await route.fulfill({
              status: 502,
              contentType: "application/json",
              body: JSON.stringify({
                statusCode: 502,
                code: "AI_SERVICE_UNAVAILABLE",
                message: "Simulated round 2 outage",
              }),
            });
            return;
          }
          await route.continue();
        });
        await sendBtn.click();
        const errorAlert = page.getByRole("alert").filter({ hasText: t("g5.challenge.errors.aiUnavailable") });
        await expect(errorAlert).toBeVisible();
        await expect(errorAlert.getByRole("button", { name: t("g5.challenge.retry") })).toBeVisible();
        await assertNoHorizontalOverflow(page, `${prefix}-challenge-r2-error`);
        await assertNoRawI18nKeys(page, `${prefix}-challenge-r2-error`);
        await saveShot(page, info, `${prefix}-challenge-r2-error.png`);
        await page.unroute("**/api/v1/challenge-support/sessions/*/replies");
      });

      const retryBtn = page.getByRole("alert").getByRole("button", { name: t("g5.challenge.retry") });
      await retryBtn.focus();
      await expect(retryBtn).toBeFocused();
      const retryReplyPromise = page.waitForResponse(
        (r) => repliesUrlPattern.test(r.url()) && r.request().method() === "POST",
        { timeout: 20000 },
      );
      await page.keyboard.press("Enter");
      expect((await retryReplyPromise).status()).toBe(200);
      await expect(page.getByText(t("g5.challenge.completedBanner"))).toBeVisible({ timeout: 15000 });
      await expect(page.getByText(t("g5.challenge.completedFooter"))).toBeVisible({ timeout: 15000 });
      await expect(page.getByRole("button", { name: t("g5.feedback.backToWork") })).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-challenge-r2-review`);
      await assertNoRawI18nKeys(page, `${prefix}-challenge-r2-review`);
      await saveShot(page, info, `${prefix}-challenge-r2-review.png`);

      // Fresh dedicated per-cell Branching target -> 05.4 (wait for real rendered Journey Review state before screenshot!) -> Dedicated Challenge Page -> early Skip (NO completedBanner)
      await page.goto(
        `${manifest.frontendURL}${buildPath(PATHS.STUDENT.BRANCHING_REVIEW, {
          caseId: branchingCell.caseId,
          attemptId: branchingCell.attemptId,
        })}`,
      );
      await expect(page.getByRole("status", { name: t("g5.common.loading") })).toHaveCount(0);
      await expect(page.getByRole("heading", { name: t("g5.review.mapTitle") })).toBeVisible();
      await expect(page.getByRole("heading", { name: t("g5.review.detailsTitle") })).toBeVisible();
      await expect(page.getByText(t("g5.review.consequence"), { exact: true }).first()).toBeVisible();
      const branchingOpenChallengeBtn = page.getByRole("button", { name: t("g5.review.openChallenge") }).first();
      await expect(branchingOpenChallengeBtn).toBeVisible();
      await expect(branchingOpenChallengeBtn).toBeEnabled();
      await assertNoHorizontalOverflow(page, `${prefix}-05.4-review`);
      await assertNoRawI18nKeys(page, `${prefix}-05.4-review`);
      await saveShot(page, info, `${prefix}-05.4-review.png`);

      await branchingOpenChallengeBtn.click();
      await expect(page).toHaveURL(new RegExp(`/student/cases/${branchingCell.caseId}/challenge/[0-9a-f-]+`, "i"));
      await expect(page.getByText(t("g5.challenge.description"))).toBeVisible();
      await page.getByRole("button", { name: t("g5.challenge.skip") }).click();
      await expect(page.getByText(t("g5.challenge.completedBanner"))).toHaveCount(0);
      await expect(page.getByRole("button", { name: t("g5.challenge.backToReview") })).toBeVisible();
      await assertNoHorizontalOverflow(page, `${prefix}-challenge-skip-branching`);
      await assertNoRawI18nKeys(page, `${prefix}-challenge-skip-branching`);
      await saveShot(page, info, `${prefix}-challenge-skip-branching.png`);

      expect(runtimeErrors).toEqual([]);
    });
  }
}
