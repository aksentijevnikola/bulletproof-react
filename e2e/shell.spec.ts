import { expect, test } from "@playwright/test";

test(
  "narrow layout, skip link, and theme selection work with a keyboard",
  { tag: "@compat" },
  async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(main).toBeFocused();

    const theme = page.getByRole("combobox", { name: "Theme" });
    await theme.focus();
    await theme.press("End");
    await expect(theme).toHaveValue("dark");
    await expect(page.locator("html")).toHaveClass("dark");
  },
);

test("an unmatched route links back to the home page", { tag: "@compat" }, async ({ page }) => {
  await page.goto("/missing");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  const home = page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Home" });
  await home.click();
  const heading = page.getByRole("heading", { name: "Build from a solid foundation" });
  await expect(heading).toBeFocused();
  await expect(home).toHaveAttribute("aria-current", "page");
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeFocused();
});

test("shell stays usable with forced colors, reduced motion and enlarged text", async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)).toBe(true);
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(
    true,
  );
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(main).toBeFocused();
});
