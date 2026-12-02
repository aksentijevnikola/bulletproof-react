import { createServer } from "node:http";

import { expect, test } from "@playwright/test";

test("same-origin mocks block unknown API requests and allow static assets", async ({ page }) => {
  await page.goto("/records");
  await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();
  expect(await page.evaluate(async () => (await fetch("/api/unhandled")).status)).toBe(500);
  expect(
    await page.evaluate(async () => (await fetch("/favicon.svg")).headers.get("content-type")),
  ).toContain("image/svg+xml");
});

test("scopes mocks to the configured origin and service prefix", async ({ page }) => {
  const received: string[] = [];
  const fixture = createServer((request, response) => {
    received.push(request.url ?? "");
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.end("loopback fixture");
  });
  await new Promise<void>((resolve, reject) => {
    fixture.once("error", reject);
    fixture.listen(4177, "127.0.0.1", resolve);
  });

  try {
    await page.goto("http://127.0.0.1:4176/records");
    await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();
    const statuses = await page.evaluate(async () => {
      const base = "http://127.0.0.1:4177";
      const unknownApi = await fetch(`${base}/service/v1/api/unhandled`);
      const otherPath = await fetch(`${base}/api/sample-records`);
      const sameOrigin = await fetch("/favicon.svg");
      return [unknownApi.status, otherPath.status, sameOrigin.status];
    });
    expect(statuses).toEqual([500, 200, 200]);
    expect(received).toEqual(["/api/sample-records"]);

    await page.getByRole("link", { name: "First sample" }).click();
    await expect(page.getByRole("heading", { name: "First sample" })).toBeVisible();
    expect(received).toEqual(["/api/sample-records"]);
  } finally {
    const closed = new Promise<void>((resolve) => fixture.close(() => resolve()));
    fixture.closeAllConnections();
    await closed;
  }
});
