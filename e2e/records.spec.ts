import { expect, test } from "@playwright/test";

import { expectAccessible } from "./support/accessibility.ts";

test("primary routes, mocked data, and rename", { tag: "@compat" }, async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Build from a solid foundation" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "Sample records" })
    .click();
  await expect(page.getByRole("heading", { name: "Sample records" })).toBeVisible();
  await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();

  await page.getByRole("link", { name: "First sample" }).click();
  await expect(page.getByRole("heading", { name: "First sample" })).toBeVisible();
  await page.getByRole("textbox", { name: "Rename this sample" }).fill("Renamed sample");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("heading", { name: "Renamed sample" })).toBeVisible();
  await expect(page).toHaveTitle("Renamed sample | Bulletproof React");

  await page.getByRole("link", { name: "All sample records" }).click();
  await expect(page.getByRole("link", { name: "Renamed sample" })).toBeVisible();
});

test("empty, recoverable error, and unknown route", async ({ page }) => {
  await page.goto("/records?mock=empty");
  await expect(page.getByText("No sample records")).toBeVisible();
  await expectAccessible(page);

  await page.goto("/records?mock=retry-once");
  await expect(page.getByRole("heading", { name: "This page could not load" })).toBeVisible();
  await expect(page).toHaveTitle("This page could not load | Bulletproof React");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();
  await expect(page).toHaveTitle("Sample records | Bulletproof React");

  await page.goto("/missing");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test(
  "record navigation and sorting are keyboard-operable on a narrow screen",
  { tag: "@compat" },
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const records = page
      .getByRole("navigation", { name: "Primary" })
      .getByRole("link", { name: "Sample records" });
    await records.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Sample records" })).toBeVisible();
    await expect(records).toHaveAttribute("aria-current", "page");
    const sort = page.getByRole("button", { name: "Title" });
    await sort.focus();
    await page.keyboard.press("Enter");
    const header = page.getByRole("columnheader", { name: "Title" });
    await expect(header).toHaveAttribute("aria-sort", "ascending");
    await page.keyboard.press("Space");
    await expect(header).toHaveAttribute("aria-sort", "descending");
    await expect(page.getByRole("status")).toHaveText("Title sorted descending");
  },
);

test("home CTA preserves the document, cache, and browser history", async ({ page }) => {
  let listRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/sample-records") listRequests++;
  });
  await page.goto("/records");
  await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();
  const initialRequests = listRequests;
  expect(initialRequests).toBe(1);
  await page.evaluate(() => document.body.setAttribute("data-original-document", "true"));
  await page.getByRole("link", { name: "Bulletproof React" }).click();
  const explore = page.getByRole("link", { name: "Explore sample records" });
  await expect(explore).toHaveAttribute("href", "/records");
  await explore.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-original-document", "true");
  expect(listRequests).toBe(initialRequests);
  await page.goBack();
  await expect(explore).toBeVisible();

  const newTab = page.context().waitForEvent("page");
  await explore.click({ modifiers: ["ControlOrMeta"] });
  await expect((await newTab).getByRole("heading", { name: "Sample records" })).toBeVisible();
  await expect(explore).toBeVisible();
});
