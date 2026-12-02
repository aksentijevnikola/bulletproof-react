import { expect, test } from "@playwright/test";

import { expectStartupFailure } from "./support/startup-failure.ts";

test("sanitizes invalid configuration during browser module evaluation", async ({ page }) => {
  const diagnostics: string[] = [];
  const unexpectedErrors: Error[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") diagnostics.push(message.text());
  });
  page.on("pageerror", (error) => unexpectedErrors.push(error));
  await page.goto("http://127.0.0.1:4178/");
  await expectStartupFailure(page);

  expect(diagnostics.join("\n")).toContain("VITE_API_BASE_URL");
  expect(diagnostics.join("\n")).not.toContain("invalid-config-marker");
  await expect(page.locator("body")).not.toContainText("invalid-config-marker");
  expect(unexpectedErrors).toEqual([]);
});

test("failed service worker registration keeps API requests from starting", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) requests.push(request.url());
  });
  await page.addInitScript(() => {
    navigator.serviceWorker.register = () => Promise.reject(new Error("Registration denied"));
  });
  await page.goto("/records");
  await expectStartupFailure(page);
  expect(requests).toEqual([]);
});

test(
  "mocked records remain available without browser storage",
  { tag: "@compat" },
  async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Access denied", "SecurityError");
        },
      });
    });
    await page.goto("/records");
    await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();
  },
);
