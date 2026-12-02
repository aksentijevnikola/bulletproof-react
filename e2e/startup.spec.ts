import { expect, test } from "@playwright/test";

import { expectStartupFailure } from "./support/startup-failure.ts";

test("recovers from a failed module download on reload", async ({ page }) => {
  await page.route("**/src/app/mount-application.tsx", (route) => route.abort(), { times: 1 });
  await page.goto("/");
  await expectStartupFailure(page);
  await page.getByRole("link", { name: "Reload page" }).click();
  await expect(page.getByRole("heading", { name: "Build from a solid foundation" })).toBeVisible();
});

test("has a visible recovery path without the expected mount element", async ({ page }) => {
  await page.route("/", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      body: (await response.text()).replace('id="root"', 'id="removed-root"'),
    });
  });
  await page.goto("/");
  await expectStartupFailure(page);
});

test(
  "operating-system theme changes survive an unavailable storage API",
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
    await page.goto("/");
    const theme = page.getByRole("combobox", { name: "Theme" });
    await expect(theme).toHaveValue("system");
    await expect(page.locator("html")).toHaveClass("dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveClass("light");
    await theme.selectOption("dark");
    await expect(page.locator("html")).toHaveClass("dark");
  },
);

test(
  "theme choice persists across a normal document reload",
  { tag: "@compat" },
  async ({ page }) => {
    await page.goto("/");
    const theme = page.getByRole("combobox", { name: "Theme" });
    await theme.selectOption("light");
    await page.reload();
    await expect(theme).toHaveValue("light");
    await expect(page.locator("html")).toHaveClass("light");
  },
);
