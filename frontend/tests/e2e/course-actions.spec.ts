import { expect, test } from "@playwright/test";

for (const width of [320, 390, 1440]) {
  test.describe(`Lecturer course controls at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, hasTouch: true, isMobile: width < 600 });
    test("edit, archive and restore stay tappable without hover", async ({ page }) => {
      await page.addInitScript(() => {
        const user = { id: "t1", role: "LECTURER", fullName: "QA", lecturerVerificationStatus: "APPROVED" };
        localStorage.setItem("edubranch-lang", "vi");
        sessionStorage.setItem("edubranch-auth", JSON.stringify({
          state: { user, accessToken: "fixture", isAuthenticated: true, rememberMe: false }, version: 0,
        }));
      });
      const course = { id: "c1", lecturer_id: "t1", name: "Thương mại điện tử", course_code: "QTKD208", active: true };
      const changes: string[] = [];
      await page.route("**/api/**", route => {
        const path = new URL(route.request().url()).pathname;
        if (route.request().method() === "PATCH") {
          changes.push(path);
          course.active = path.endsWith("/restore");
          return route.fulfill({ json: { data: course } });
        }
        return route.fulfill({ json: { data: path.endsWith("/courses") ? [course] : [] } });
      });
      await page.goto("/lecturer/courses");
      const card = page.locator("main article");
      const dialog = page.getByRole("dialog");
      for (const label of ["Chỉnh sửa", "Lưu trữ", "Khôi phục"]) {
        const action = card.getByRole("button", { name: new RegExp("^" + label) });
        await expect(action).toHaveText(label);
        await expect(action).toBeInViewport();
        expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        await action.tap();
        await expect(dialog).toBeVisible();
        if (label === "Chỉnh sửa") {
          await expect(dialog.locator("input").first()).toHaveValue(course.name);
          await page.keyboard.press("Escape");
        } else {
          await dialog.getByRole("button", { name: label, exact: true }).tap();
        }
        await expect(dialog).toHaveCount(0);
        await expect(page).toHaveURL(/\/lecturer\/courses$/);
      }
      expect(changes).toEqual(["/api/v1/courses/c1/archive", "/api/v1/courses/c1/restore"]);
      await expect(card.getByText("Chỉnh sửa", { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  });
}
