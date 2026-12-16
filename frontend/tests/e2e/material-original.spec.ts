import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import vi from "../../src/locales/vi.json" with { type: "json" };
import en from "../../src/locales/en.json" with { type: "json" };

// Existing lecturer-owned COMPLETED material without preview_text, on an isolated local copy.
const { T0_COURSE, T0_FILE, T0_SHA256, T0_LECTURER, T0_PASSWORD } = process.env;
test.skip(!T0_COURSE || !T0_FILE || !T0_SHA256 || !T0_LECTURER || !T0_PASSWORD, "Requires local T0 fixture");

test("download an indexed original without a preview", async ({ page, baseURL }) => {
  expect(new URL(baseURL!).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  await page.goto("/login");
  await page.locator('input[type=email]').fill(T0_LECTURER!);
  await page.locator('input[type=password]').fill(T0_PASSWORD!);
  const [login] = await Promise.all([
    page.waitForResponse(r => r.request().method() === "POST" && r.url().endsWith("/auth/login")),
    page.locator('button[type=submit]').first().click(),
  ]);
  expect(login.ok(), `Lecturer login HTTP ${login.status()}`).toBe(true);
  await page.waitForURL("**/lecturer/dashboard");

  for (const [language, copy] of Object.entries({ vi, en })) {
    for (const width of [1440, 390]) {
      await test.step(`${language} · ${width}`, async () => {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(lang => localStorage.setItem("edubranch-lang", lang), language);
        await page.goto(`/lecturer/courses/${T0_COURSE}/materials`);
        const button = page.getByRole("button", {
          name: `${copy.g2.materials.downloadOriginal} ${T0_FILE}`,
          exact: true,
        });
        await expect(button).toBeVisible();
        await button.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await button.focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(button).toBeFocused();
        const row = page.getByRole("listitem").filter({ has: button });
        await row.screenshot({ path: test.info().outputPath(`focused-${language}-${width}.png`) });

        // Simulate a broken transfer once, then download from the actual gateway.
        await page.route("**/materials/*/file", route => route.abort("failed"), { times: 1 });
        await button.press("Enter");
        await expect(page.getByText(copy.g2.materials.downloadFailed, { exact: true })).toBeVisible();
        const [download] = await Promise.all([page.waitForEvent("download"), button.press("Enter")]);
        expect(download.suggestedFilename()).toBe(T0_FILE);
        const original = await readFile(await download.path());
        expect(createHash("sha256").update(original).digest("hex")).toBe(T0_SHA256);
        await page.reload();
        await expect(button).toBeVisible();
      });
    }
  }
});
