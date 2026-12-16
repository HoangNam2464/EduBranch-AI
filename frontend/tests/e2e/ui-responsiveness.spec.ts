import { expect, test } from "@playwright/test";

const email = "a".repeat(30) + "@example.org";
const department = "Công nghệ thông tin";

for (const lang of ["vi", "en"]) {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 960 }]) {
    test(`admin name opens details and account actions remain readable (${lang}, ${viewport.width})`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.addInitScript((language) => {
        localStorage.setItem("edubranch-lang", language);
        const user = { id: "admin", role: "ADMIN", fullName: "QA Admin", email: "admin@example.org" };
        sessionStorage.setItem("edubranch-auth", JSON.stringify({
          state: { user, accessToken: "fixture", isAuthenticated: true, rememberMe: false },
          version: 0,
        }));
      }, lang);
      await page.route("**/api/**", (route) => {
        const data = new URL(route.request().url()).pathname.endsWith("/admin/users") ? {
          users: [{
            id: "lecturer", name: "Nguyễn Thu Trang", email, department,
            role: "LECTURER", status: "ACTIVE", lecturerVerificationStatus: "PENDING",
            createdAt: "2026-12-01T00:00:00Z",
          }],
          metrics: { totalUsers: 1, lecturers: 1, students: 0, lockedUsers: 0, pendingLecturers: 1 },
          total: 1, page: 1, size: 10,
        } : {};
        return route.fulfill({ json: { data } });
      });
      await page.goto("/admin/users");
      const row = page.locator("tbody tr").filter({ hasText: email });
      await expect(row).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await page.evaluate(() => document.fonts.ready);
      for (const text of [email, department]) {
        const label = row.getByText(text, { exact: true });
        await expect(label).toBeVisible();
        expect(await label.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
      }
      const opener = row.getByRole("button", { name: "Nguyễn Thu Trang", exact: true });
      await expect(opener).toBeVisible();
      await expect(row.locator("button")).toHaveCount(4);
      const actions = row.locator("td:last-child button");
      await expect(actions).toHaveCount(3);
      const boxes = await actions.evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().toJSON()));
      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(viewport.width);
        expect(box.height).toBeGreaterThanOrEqual(32);
      }
      expect(boxes[1].top).toEqual(boxes[2].top);
      expect(boxes[1].top).toBeGreaterThanOrEqual(boxes[0].bottom);
      await opener.press("Enter");
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(opener).toBeFocused();
    });
  }
}

for (const width of [390, 1440]) {
  test.describe(`task-first navigation at ${width}px`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 960 } });

    test("keyboard step navigation keeps its response nearby", async ({ page }) => {
      await page.goto("/");
      const steps = page.locator("ol:has([aria-current=step]) button");
      await expect(steps).toHaveCount(5);
      for (const button of await steps.all()) {
        await button.focus();
        await page.keyboard.press("Enter");
        await expect(button).toBeFocused();
        await expect(button).toHaveAttribute("aria-current", "step");
        const gap = await button.evaluate(el => {
          const row = el.closest("li")!;
          const local = row.querySelector("p");
          const message = local?.offsetHeight ? local : row.closest("ol")!.nextElementSibling!;
          return message.getBoundingClientRect().top - el.getBoundingClientRect().bottom;
        });
        expect(gap).toBeGreaterThanOrEqual(0);
        expect(gap).toBeLessThan(60);
      }
    });

    test("admin rubric search, pagination, expansion and reload", async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem("edubranch-lang", "en");
        sessionStorage.setItem("edubranch-auth", JSON.stringify({
          state: { user: { id: "fixture", role: "ADMIN", fullName: "QA Admin" },
            accessToken: "fixture", isAuthenticated: true, rememberMe: false }, version: 0,
        }));
      });
      const rows = Array.from({ length: 23 }, (_, i) => ({
        id: String(i), caseId: "case-" + i, caseTitle: "Example " + i,
        realismScore: 3, difficultyScore: 4, alignmentScore: 5,
        notes: "Note " + i, createdAt: "2026-01-01T00:00:00Z",
      }));
      await page.route("**/api/**", route => {
        const path = new URL(route.request().url()).pathname;
        const data = path.endsWith("/evaluation/rubrics") ? rows
          : path.endsWith("/admin/cases") ? { cases: rows.map(row => ({
            id: row.caseId, title: row.caseTitle, courseCode: "CS1", status: "DRAFT",
          })), total: rows.length } : {};
        return route.fulfill({ json: { data } });
      });
      await page.goto("/admin/rubric");
      const list = page.locator("main article");
      await expect(list).toHaveCount(10);
      await page.locator("main nav button").filter({hasText: /^2$/}).click();
      await expect(page).toHaveURL(/rubricPage=2/);
      await list.first().getByRole("link").click();
      await expect(page).toHaveURL(/rubric\/case-10/);
      await page.goBack();
      await expect(page).toHaveURL(/rubricPage=2/);
      await page.reload();
      await expect(list.first()).toContainText("Example 10");
      await list.first().locator("summary").click();
      await expect(list.first().getByText("Note 10", {exact: true})).toBeVisible();
      const search = page.locator("main input[type=search]");
      await search.fill("Example 22");
      await expect(list).toHaveCount(1);
      await expect(list.first()).toContainText("Example 22");
      await search.fill("zzz");
      await expect(list).toHaveCount(0);
      await search.clear();
      await expect(list).toHaveCount(10);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    });
  });
}

for (const width of [390, 1440]) {
  test(`challenge retains a reply after a slow failed request at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => {
      localStorage.setItem("edubranch-lang", "en");
      sessionStorage.setItem("edubranch-auth", JSON.stringify({
        state: { user: { id: "fixture", role: "STUDENT", fullName: "Test Student" },
          accessToken: "fixture", isAuthenticated: true, rememberMe: false }, version: 0,
      }));
    });
    let replies = 0;
    await page.route("**/api/**", async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/replies")) {
        replies++;
        await new Promise(resolve => setTimeout(resolve, 800));
        return route.fulfill({ status: 503, json: { message: "Unavailable" } });
      }
      const data = path.endsWith("/sessions/session1") ? {
        id: "session1", caseId: "case1", currentRound: 1, isCompleted: false,
        reviewSubmissionId: "sub1", learningMode: "REVIEW_STUDY",
        contextSummary: { promptText: "Case context", reasoningText: "Test reasoning" },
        messages: [{ id: "q1", role: "CHALLENGE_SUPPORT", roundNumber: 1, content: "What if demand grows?" }],
      } : {};
      return route.fulfill({ json: { data } });
    });
    await page.goto("/student/cases/case1/challenge/session1");
    await expect(page.getByText("What if demand grows?")).toBeVisible();
    const reply = page.locator("textarea");
    const answer = "I would compare demand with available capacity.";
    await reply.fill(answer);
    const send = page.locator("button[aria-busy]").filter({ hasText: /Send round/ });
    await send.click();
    await expect(reply).toBeDisabled();
    await expect(page.locator("main [role=alert]").first()).toBeVisible();
    await expect(reply).toBeEnabled();
    await expect(reply).toHaveValue(answer);
    expect(replies).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const width of [390, 1440]) {
  test.describe(`course workflows at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("invalid invitation keeps its input and does not enroll", async ({ page }) => {
      await page.addInitScript(() => {
        sessionStorage.setItem("edubranch-auth", JSON.stringify({
          state: { user: { id: "s1", role: "STUDENT", fullName: "Test Student" },
            accessToken: "fixture", isAuthenticated: true, rememberMe: false }, version: 0,
        }));
      });
      let attempts = 0;
      await page.route("**/api/**", route => {
        if (route.request().url().endsWith("/courses/enroll")) {
          attempts++;
          return route.fulfill({ status: 400, json: { message: "Invalid" } });
        }
        return route.fulfill({ json: { data: [] } });
      });
      await page.goto("/student/courses?join=true");
      const dialog = page.getByRole("dialog");
      const code = dialog.locator("input");
      await code.fill("TEST001");
      await code.press("Enter");
      await expect(dialog.getByRole("alert")).toBeVisible();
      await expect(code).toHaveValue("TEST001");
      expect(attempts).toBe(1);
    });

    test("source and snippet keyboard navigation is reversible", async ({ page }) => {
      await page.addInitScript(() => {
        sessionStorage.setItem("edubranch-auth", JSON.stringify({
          state: { user: { id: "l1", role: "LECTURER", fullName: "Test Lecturer" },
            accessToken: "fixture", isAuthenticated: true, rememberMe: false }, version: 0,
        }));
      });
      const file = "Lecture".repeat(18) + ".pdf";
      await page.route("**/api/**", route => {
        const path = new URL(route.request().url()).pathname;
        const data = path.endsWith("/materials/doc1") ? {
          id: "doc1", original_filename: file, mime_type: "application/pdf",
          course_id: "course1", processing_status: "COMPLETED", chunk_count: 1,
          uploaded_at: "2026-01-01T00:00:00Z", size_bytes: 1000,
        } : path.endsWith("/doc1/chunks") ? {
          materialId: "doc1", courseId: "course1", processingStatus: "COMPLETED",
          chunkCount: 1, pageCount: 1, totalTokens: 5, embeddingModel: null,
          chunks: [{ id: "c1", chunkIndex: 0, chunkText: "Test paragraph", pageNumber: 1 }],
        } : path.endsWith("/materials") ? [] : { id: "course1", course_code: "C1", name: "Course" };
        return route.fulfill({ json: { data } });
      });
      await page.goto("/lecturer/courses/course1/materials/doc1/rag");
      const chunk = page.locator("#rag-chunk-c1");
      await chunk.press("Enter");
      await expect(page.locator("#rag-source")).toBeFocused();
      await expect(chunk).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Enter");
      await expect(chunk).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  });
}
