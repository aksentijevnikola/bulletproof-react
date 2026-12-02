import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

import { expect, test } from "@playwright/test";

import { captureCspViolations, productionURL } from "./support/production.ts";
import { expectStartupFailure } from "./support/startup-failure.ts";

test.use({ baseURL: productionURL });

const dist = new URL("../dist/", import.meta.url);
const homeName = "Build from a solid foundation";
const budget = { javascriptGzip: 125_000, stylesheetGzip: 5_000, largestJavaScript: 350_000 };

test("production home stays within the shipping asset budgets", async ({ page }, testInfo) => {
  const assets = new Set<string>();
  const failed: string[] = [];
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin !== productionURL || !/\.(?:js|css)$/.test(url.pathname)) return;
    if (response.ok()) assets.add(url.pathname.slice(1));
    else failed.push(url.pathname);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: homeName })).toBeVisible();
  expect(failed).toEqual([]);

  const initial = await Promise.all(
    Array.from(assets, async (file) => {
      const bytes = await readFile(new URL(file, dist));
      return { file, raw: bytes.length, gzip: gzipSync(bytes).length };
    }),
  );
  const shippedJavaScript = (await readdir(dist, { recursive: true })).filter((file) =>
    file.endsWith(".js"),
  );
  const allSizes = await Promise.all(
    shippedJavaScript.map(async (file) => ({
      file,
      raw: (await readFile(new URL(file.replaceAll("\\", "/"), dist))).length,
    })),
  );
  const largest = allSizes.reduce((max, asset) => (asset.raw > max.raw ? asset : max));
  const javascript = initial.filter((asset) => asset.file.endsWith(".js"));
  const stylesheets = initial.filter((asset) => asset.file.endsWith(".css"));
  const javascriptGzip = javascript.reduce((total, asset) => total + asset.gzip, 0);
  const stylesheetGzip = stylesheets.reduce((total, asset) => total + asset.gzip, 0);

  await testInfo.attach("production asset sizes", {
    body: JSON.stringify({ initial, largest, javascriptGzip, stylesheetGzip, budget }, null, 2),
    contentType: "application/json",
  });
  expect(javascript).not.toHaveLength(0);
  expect(stylesheets).not.toHaveLength(0);
  expect(javascriptGzip, "initial home JavaScript (gzip bytes)").toBeLessThanOrEqual(
    budget.javascriptGzip,
  );
  expect(stylesheetGzip, "initial home CSS (gzip bytes)").toBeLessThanOrEqual(
    budget.stylesheetGzip,
  );
  expect(largest.raw, largest.file).toBeLessThanOrEqual(budget.largestJavaScript);
});

test(
  "production honors the persisted theme before React loads",
  { tag: "@compat" },
  async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => localStorage.setItem("bulletproof-react-theme", "dark"));
    const diagnostics = await captureCspViolations(page);
    let releaseMount: () => void = () => {};
    const mount = new Promise<void>((resolve) => {
      releaseMount = resolve;
    });
    await page.route("**/assets/mount-application-*.js", async (route) => {
      await mount;
      await route.continue();
    });

    try {
      const response = await page.goto("/", { waitUntil: "commit" });
      const csp = response?.headers()["content-security-policy"];
      expect(csp).toContain("script-src 'self'");
      expect(csp).not.toContain("unsafe-inline");
      await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
      await expect(page.getByRole("heading", { name: homeName })).toHaveCount(0);
    } finally {
      releaseMount();
    }

    await expect(page.getByRole("heading", { name: homeName })).toBeVisible();
    expect(
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
    ).toBe(0);
    expect(diagnostics).toEqual([]);
  },
);

test(
  "production startup remains readable and recovers without application CSS",
  { tag: "@compat" },
  async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.route("**/assets/mount-application-*.css", (route) => route.abort(), { times: 1 });
    await page.goto("/");
    await expectStartupFailure(page);
    await expect(page).toHaveTitle("The application could not start | Bulletproof React");
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light dark");
    await page.getByRole("link", { name: "Reload page" }).click();
    await expect(page.getByRole("heading", { name: homeName })).toBeVisible();
  },
);

test(
  "production recovery remains available when the initial entry fails",
  { tag: "@compat" },
  async ({ page }) => {
    const diagnostics = await captureCspViolations(page);
    const entry = "**/assets/index-*.js";
    await page.route(entry, (route) => route.abort());
    await page.goto("/?from=recovery");
    await expectStartupFailure(page);
    await expect(page).toHaveTitle("The application could not start | Bulletproof React");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Reload page" })).toBeFocused();
    await page.unroute(entry);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: homeName })).toBeVisible();
    await expect(page).toHaveURL("/?from=recovery");
    expect(diagnostics).toEqual([]);
  },
);

test(
  "production follows system colors before startup when storage is denied",
  { tag: "@compat" },
  async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Access denied", "SecurityError");
        },
      });
    });
    let releaseMount: () => void = () => {};
    const mount = new Promise<void>((resolve) => {
      releaseMount = resolve;
    });
    await page.route("**/assets/mount-application-*.js", async (route) => {
      await mount;
      await route.continue();
    });
    const html = page.locator("html");
    try {
      await page.goto("/", { waitUntil: "commit" });
      await expect(html).toHaveCSS("background-color", "oklch(0.18 0.012 250)");
      await expect(page.getByRole("heading", { name: homeName })).toHaveCount(0);
      await page.emulateMedia({ colorScheme: "light" });
      await expect(html).toHaveCSS("background-color", "oklch(0.985 0.004 250)");
    } finally {
      releaseMount();
    }
    const theme = page.getByRole("combobox", { name: "Theme" });
    await expect(theme).toHaveValue("system");
    await theme.selectOption("dark");
    await expect(html).toHaveClass("dark");
    await page.reload();
    await expect(theme).toHaveValue("system");
    await expect(html).toHaveClass("light");
  },
);
