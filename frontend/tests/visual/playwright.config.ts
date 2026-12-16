import { defineConfig } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const envFile = join(dirname(fileURLToPath(import.meta.url)), "../../.env.visual.local");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

export default defineConfig({
  testDir: ".",
  testMatch: "visual.spec.ts",
  globalSetup: "./global-setup.ts",
  outputDir: "../../test-results/visual/artifacts",
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: process.env.VISUAL_BASE_URL ?? "http://localhost:5173",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "vi-VN",
    launchOptions: { args: ["--hide-scrollbars", "--font-render-hinting=none"] },
  },
});
