import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

type Account = { email: string; password: string };
type Fixture = {
  users: Record<"lecturer" | "other" | "student", Account>;
  reviewNew: string;
  pendingSubmission: string;
  lateSubmission: string;
  conflictSubmission: string;
  submission: string;
  reflectedSubmission: string;
};

function loadFixture() {
  const { RCV05_FEEDBACK_FIXTURE, VISUAL_BASE_URL, VISUAL_API_URL } = process.env;
  if (
    !RCV05_FEEDBACK_FIXTURE ||
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(VISUAL_BASE_URL ?? "") ||
    !/^http:\/\/127\.0\.0\.1:\d+\/api\/v1$/.test(VISUAL_API_URL ?? "")
  ) {
    throw new Error("04.2b verification requires an explicit local QA fixture, frontend and gateway.");
  }
  const fixture = JSON.parse(readFileSync(RCV05_FEEDBACK_FIXTURE, "utf8")) as Fixture;
  for (const { email } of Object.values(fixture.users)) {
    if (!email.endsWith("@rcv05.test")) throw new Error("Expected disposable RCV-05 QA accounts.");
  }
  return { fixture, frontend: VISUAL_BASE_URL!, api: VISUAL_API_URL! };
}

const queue = "/lecturer/feedback";
const reviewedTitle = "Phân bổ ngân sách cộng đồng";
const pendingTitle = "Đánh giá kế hoạch dự phòng";
const reflectedTitle = "Đánh giá phương án học tập sau phản hồi";
const pendingAnswer = "Ưu tiên phương án kiểm tra chi phí trước khi đặt hàng.";
const backToQueueLabel = "Về hàng đợi phản hồi";

function deferred() {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => { release = resolve; });
  return { wait, release };
}

async function login(page: Page, role: keyof Fixture["users"]) {
  const { fixture, frontend, api } = loadFixture();
  await page.route("**/api/v1/**", (route) =>
    route.request().url().startsWith(api + "/") ? route.continue() : route.abort("blockedbyclient"),
  );
  await page.goto(frontend + "/login");
  await page.locator('input[type="email"]').fill(fixture.users[role].email);
  await page.locator('input[type="password"]').fill(fixture.users[role].password);
  const signedIn = page.waitForResponse((response) =>
    response.url() === api + "/auth/login" && response.request().method() === "POST",
  );
  await page.locator('button[type="submit"]').click();
  expect((await signedIn).status()).toBe(200);
  await expect(page).toHaveURL(role === "student" ? /\/student/ : /\/lecturer/);
}

function main(page: Page) {
  return page.getByRole("main");
}

test("04.2b binds the URL, returns to the filtered queue and supports reload", async ({ page }) => {
  const { fixture, frontend } = loadFixture();
  await login(page, "lecturer");
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto(frontend + queue);
  const search = main(page).getByRole("searchbox");
  await search.fill(reviewedTitle);
  const row = main(page).getByRole("row").filter({ hasText: reviewedTitle });
  await row.getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(frontend + queue + "/" + fixture.submission);
  await expect(main(page).getByRole("heading", { name: reviewedTitle })).toBeVisible();
  await expect(main(page).getByText("Bổ sung tiêu chí đo lường tác động và mốc kiểm tra chi phí.")).toBeVisible();
  await expect(main(page).locator("textarea")).toHaveCount(0);
  await page.reload();
  await expect(main(page).getByRole("heading", { name: reviewedTitle })).toBeVisible();
  await main(page).getByRole("button", { name: backToQueueLabel }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(frontend + queue);
  await expect(search).toHaveValue(reviewedTitle);
  await expect(row.getByRole("button")).toBeFocused();
  await expect(main(page).getByRole("row").filter({ hasText: reflectedTitle })).toHaveCount(0);
});

test("04.2b covers bad URL, another Lecturer and wrong role without the composer", async ({ page, browser }) => {
  const { fixture, frontend } = loadFixture();
  await login(page, "lecturer");
  await page.goto(frontend + queue + "/unknown");
  await expect(main(page).getByRole("button", { name: backToQueueLabel })).toBeVisible();
  await expect(main(page).locator("textarea")).toHaveCount(0);

  for (const role of ["other", "student"] as const) {
    const context = await browser.newContext();
    try {
      const viewer = await context.newPage();
      await login(viewer, role);
      await viewer.goto(frontend + queue + "/" + fixture.pendingSubmission);
      if (role === "other") {
        await expect(main(viewer).getByRole("button", { name: backToQueueLabel })).toBeVisible();
      } else {
        await expect(main(viewer).getByRole("heading", { name: /không có quyền truy cập/i })).toBeVisible();
        await expect(viewer).toHaveURL(frontend + queue + "/" + fixture.pendingSubmission);
      }
      await expect(main(viewer).getByText(pendingAnswer)).toHaveCount(0);
      await expect(main(viewer).locator("textarea")).toHaveCount(0);
    } finally {
      await context.close();
    }
  }
});

test("04.2b preserves text on retry and keeps a successful write when refresh fails", async ({ page, browser }) => {
  const { fixture, frontend, api } = loadFixture();
  await login(page, "lecturer");
  await page.goto(frontend + queue + "/" + fixture.pendingSubmission);
  await expect(main(page).getByRole("heading", { name: pendingTitle })).toBeVisible();
  const input = main(page).locator("textarea");
  const submit = main(page).locator('button[type="submit"]');
  const feedback = "Đối chiếu chi phí dự phòng theo từng tháng và nêu rõ điều kiện cần điều chỉnh ngân sách.";
  await expect(input).toHaveAttribute("maxlength", "3000");
  await input.fill(feedback);

  let failedSends = 0;
  await page.route(api + "/lecturer-feedback", (route) => {
    failedSends += 1;
    return route.fulfill({ status: 503, json: { statusCode: 503 } });
  }, { times: 1 });
  await submit.click();
  await expect(main(page).getByRole("alert")).toBeVisible();
  await expect(input).toHaveValue(feedback);
  expect(failedSends).toBe(1);

  let persistedSends = 0;
  await page.route(api + "/lecturer-feedback", async (route) => {
    persistedSends += 1;
    const data = route.request().postDataJSON();
    expect(data).toEqual({ reviewSubmissionId: fixture.pendingSubmission, feedbackText: feedback });
    await route.continue();
  });
  await page.route((url) => url.href.startsWith(api + "/lecturer-feedback/submissions?"),
    (route) => route.fulfill({ status: 503, json: { statusCode: 503 } }), { times: 1 });
  const saved = page.waitForResponse((response) =>
    response.url() === api + "/lecturer-feedback" && response.status() === 201,
  );
  await submit.click();
  await saved;
  await expect(main(page).getByText(feedback)).toBeVisible();
  await expect(input).toHaveCount(0);
  await expect(main(page).getByRole("button", { name: /Thử lại/i })).toBeVisible();
  await main(page).getByRole("button", { name: /Thử lại/i }).click();
  await expect(main(page).getByText(feedback)).toBeVisible();
  await expect(input).toHaveCount(0);
  expect(persistedSends).toBe(1);

  const context = await browser.newContext();
  try {
    const student = await context.newPage();
    await login(student, "student");
    await student.goto(frontend + "/student/cases/" + fixture.reviewNew + "/review-study/" + fixture.pendingSubmission + "/feedback");
    await expect(main(student).getByText(feedback)).toBeVisible();
    await expect(main(student).locator("textarea")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("04.2b keeps late requests bound to the submission that started them", async ({ page }) => {
  const { fixture, frontend, api } = loadFixture();
  const target = frontend + queue + "/" + fixture.lateSubmission;
  const oldTitle = "Phương án theo dõi chi phí sau phê duyệt";
  const readStarted = deferred();
  const finishRead = deferred();
  const writeReachedGateway = deferred();
  const finishWrite = deferred();
  const marker = "Bổ sung tiêu chí đánh giá mức dự phòng ở kỳ theo dõi tiếp theo.";

  async function openReviewedItem() {
    await page.getByRole("navigation", { name: "Điều hướng chính" })
      .getByRole("link", { name: "Phản hồi sinh viên" }).click();
    await main(page).getByRole("searchbox").fill(reviewedTitle);
    await main(page).getByRole("row").filter({ hasText: reviewedTitle }).getByRole("button").click();
    await expect(main(page).getByRole("heading", { name: reviewedTitle })).toBeVisible();
  }

  await login(page, "lecturer");
  await page.route(api + "/review-study/submissions/" + fixture.lateSubmission, async (route) => {
    const response = await route.fetch();
    readStarted.release();
    await finishRead.wait;
    await route.fulfill({ response });
  }, { times: 1 });
  try {
    await page.goto(target);
    await readStarted.wait;
    await openReviewedItem();
    finishRead.release();
    await expect(main(page).getByRole("heading", { name: oldTitle })).toHaveCount(0);
    await expect(main(page).locator("textarea")).toHaveCount(0);
  } finally {
    finishRead.release();
  }

  await page.goto(target);
  await expect(main(page).getByRole("heading", { name: oldTitle })).toBeVisible();
  await main(page).locator("textarea").fill(marker);
  let writes = 0;
  await page.route(api + "/lecturer-feedback", async (route) => {
    writes += 1;
    const response = await route.fetch();
    expect(response.status()).toBe(201);
    writeReachedGateway.release();
    await finishWrite.wait;
    await route.fulfill({ response });
  });
  try {
    const written = page.waitForResponse((response) =>
      response.url() === api + "/lecturer-feedback" && response.status() === 201,
    );
    await main(page).locator('button[type="submit"]').click();
    await writeReachedGateway.wait;
    await openReviewedItem();
    finishWrite.release();
    await written;
    await expect(main(page).getByText(marker)).toHaveCount(0);
    await expect(main(page).getByRole("heading", { name: reviewedTitle })).toBeVisible();
    await expect(main(page).locator("textarea")).toHaveCount(0);
    expect(writes).toBe(1);
  } finally {
    finishWrite.release();
  }
  await page.goto(target);
  await expect(main(page).getByText(marker)).toBeVisible();
  await expect(main(page).locator("textarea")).toHaveCount(0);
});

test("04.2b reconciles a conflict from two open tabs to the single saved feedback", async ({ page, context }) => {
  const { fixture, frontend, api } = loadFixture();
  const target = frontend + queue + "/" + fixture.conflictSubmission;
  const submittedText = "Nêu căn cứ định lượng cho từng phương án trước khi đề xuất lựa chọn.";
  const staleText = "Kiểm tra lại điều kiện điều chỉnh ngân sách ở từng giai đoạn thực hiện.";
  await login(page, "lecturer");
  const otherTab = await context.newPage();
  try {
    await otherTab.route("**/api/v1/**", (route) =>
      route.request().url().startsWith(api + "/") ? route.continue() : route.abort("blockedbyclient"),
    );
    await Promise.all([page.goto(target), otherTab.goto(target)]);
    await main(page).locator("textarea").fill(submittedText);
    await main(otherTab).locator("textarea").fill(staleText);
    const sent = page.waitForResponse((response) =>
      response.url() === api + "/lecturer-feedback" && response.request().method() === "POST",
    );
    await main(page).locator('button[type="submit"]').click();
    expect((await sent).status()).toBe(201);
    const conflict = otherTab.waitForResponse((response) =>
      response.url() === api + "/lecturer-feedback" && response.request().method() === "POST",
    );
    await main(otherTab).locator('button[type="submit"]').click();
    expect((await conflict).status()).toBe(409);
    await expect(main(otherTab).getByText(submittedText)).toBeVisible();
    await expect(main(otherTab).getByText(staleText)).toHaveCount(0);
    await expect(main(otherTab).locator("textarea")).toHaveCount(0);
  } finally {
    await otherTab.close();
  }
});
