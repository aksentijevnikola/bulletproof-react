import { expect, test } from "@playwright/test";

import { expectAccessible } from "./support/accessibility.ts";
import { captureCspViolations, productionURL } from "./support/production.ts";

test.use({ baseURL: productionURL });

const records = [
  { id: "sample-1", title: "First sample", summary: "First record", status: "ready" },
  { id: "sample-2", title: "Second sample", summary: "Second record", status: "draft" },
];

test("production intent warms the record cache without home API traffic", async ({ page }) => {
  const diagnostics = await captureCspViolations(page);
  const requests: string[] = [];
  await page.route("**/api/sample-records", async (route) => {
    requests.push(route.request().method());
    await route.fulfill({ json: { items: records } });
  });
  await page.route("**/api/sample-records/sample-1", (route) =>
    route.fulfill({ json: records[0] }),
  );
  await page.goto("/");
  const link = page.getByRole("navigation", { name: "Primary" }).getByRole("link", {
    name: "Sample records",
  });
  await expect(link).toBeVisible();
  expect(requests).toEqual([]);
  await Promise.all([
    page.waitForResponse((response) => response.url().endsWith("/api/sample-records")),
    link.hover(),
  ]);
  await expect(page).toHaveURL(productionURL + "/");

  await link.press("Enter");
  const title = page.getByRole("heading", { name: "Sample records" });
  await expect(title).toBeFocused();
  await expect(page).toHaveTitle("Sample records | Bulletproof React");
  await expect(page.getByRole("link", { name: "First sample" })).toBeVisible();
  expect(requests).toEqual(["GET"]);

  await page.getByRole("link", { name: "First sample" }).click();
  await expect(page.getByRole("heading", { name: "First sample" })).toBeVisible();
  expect(diagnostics).toEqual([]);
});

test("a failed background refetch preserves a draft and one submission updates both caches", async ({
  page,
}) => {
  let first = { ...records[0] };
  let rejectRead = false;
  let details = 0;
  let writes = 0;
  let releaseWrite: () => void = () => {};
  const writePending = new Promise<void>((resolve) => {
    releaseWrite = resolve;
  });

  await page.route("**/api/sample-records", (route) =>
    route.fulfill({ json: { items: [first, records[1]] } }),
  );
  await page.route("**/api/sample-records/sample-2", (route) =>
    route.fulfill({ json: records[1] }),
  );
  await page.route("**/api/sample-records/sample-1", async (route) => {
    if (route.request().method() === "PATCH") {
      writes++;
      await writePending;
      first = { ...first, title: route.request().postDataJSON().title };
    } else {
      details++;
      if (rejectRead) {
        await route.fulfill({ status: 503, json: {} });
        return;
      }
    }
    await route.fulfill({ json: first });
  });

  try {
    await page.goto("/records");
    await page.getByRole("link", { name: "First sample" }).click();
    const input = page.getByRole("textbox", { name: "Rename this sample" });
    await input.fill("Local draft");

    rejectRead = true;
    await page.clock.setFixedTime(new Date(Date.now() + 31_000));
    await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
    await expect(
      page.getByRole("heading", { name: "Could not refresh this record" }),
    ).toBeVisible();
    await expect(input).toHaveValue("Local draft");

    rejectRead = false;
    first = { ...first, title: "Server update" };
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { name: "Server update" })).toBeVisible();
    await expect(input).toHaveValue("Local draft");

    const readsBeforeWrite = details;
    await input.evaluate((field: HTMLInputElement) => {
      field.form?.requestSubmit();
      field.form?.requestSubmit();
    });
    await expect(page.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect(page.getByRole("status")).toHaveText("Saving name…");
    await expect.poll(() => writes).toBe(1);
    releaseWrite();
    await expect(page.getByRole("heading", { name: "Local draft" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Name saved.");
    await expectAccessible(page);
    expect(writes).toBe(1);
    expect(details).toBe(readsBeforeWrite);

    await input.fill("Unsaved after rename");
    await page.getByRole("link", { name: "All sample records" }).click();
    await expect(page.getByRole("link", { name: "Local draft" })).toBeVisible();
    await page.getByRole("link", { name: "Second sample" }).click();
    await expect(input).toHaveValue("Second sample");
    await page.goBack();
    await page.getByRole("link", { name: "Local draft" }).click();
    await expect(input).toHaveValue("Local draft");
    expect(details).toBe(readsBeforeWrite);
  } finally {
    releaseWrite();
  }
});

test("record loading, list layout, and rename states pass axe", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.setViewportSize({ width: 320, height: 800 });
  let releaseList: () => void = () => {};
  const listPending = new Promise<void>((resolve) => {
    releaseList = resolve;
  });
  await page.route("**/api/sample-records", async (route) => {
    await listPending;
    await route.fulfill({
      json: { items: [{ ...records[0], title: "Untitled record", summary: "x".repeat(120) }] },
    });
  });
  await page.route("**/api/sample-records/sample-1", (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({ status: 503, json: {} })
      : route.fulfill({ json: { ...records[0], title: " " } }),
  );

  try {
    await page.goto("/records");
    await expect(page.getByText("Loading sample records…")).toBeVisible();
    await expectAccessible(page);
  } finally {
    releaseList();
  }
  await expect(page.getByRole("table", { name: "Sample records" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expectAccessible(page);

  await page.getByRole("link", { name: "Untitled record" }).click();
  await expect(page.getByRole("heading", { name: "Untitled sample record" })).toBeVisible();
  await page.getByRole("button", { name: "Save name" }).click();
  const input = page.getByRole("textbox", { name: "Rename this sample" });
  await expect(input).toHaveAccessibleDescription("Enter a title");
  await expectAccessible(page);

  await input.fill("Draft title");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("alert")).toHaveText("Could not save the name. Try again.");
  await expectAccessible(page);
});

test("a first list request that overlaps rename finishes with the saved title", async ({
  page,
}) => {
  let finishWrite: () => void = () => {};
  let finishRead: () => void = () => {};
  const writing = new Promise<void>((resolve) => {
    finishWrite = resolve;
  });
  const reading = new Promise<void>((resolve) => {
    finishRead = resolve;
  });
  let listRequests = 0;

  await page.route("**/api/sample-records", async (route) => {
    listRequests++;
    await reading;
    await route.fulfill({ json: { items: records } });
  });
  await page.route("**/api/sample-records/sample-1", async (route) => {
    if (route.request().method() === "PATCH") {
      await writing;
      await route.fulfill({ json: { ...records[0], title: "Saved during navigation" } });
    } else {
      await route.fulfill({ json: records[0] });
    }
  });

  try {
    await page.goto("/records/sample-1");
    await page.getByRole("textbox", { name: "Rename this sample" }).fill("Saved during navigation");
    await Promise.all([
      page.waitForRequest((request) => request.method() === "PATCH"),
      page.getByRole("button", { name: "Save name" }).click(),
    ]);
    await Promise.all([
      page.waitForRequest((request) => request.url().endsWith("/api/sample-records")),
      page.getByRole("link", { name: "All sample records" }).click(),
    ]);
    const response = page.waitForResponse((item) => item.request().method() === "PATCH");
    finishWrite();
    await response;
    await expect(page.getByText("Loading sample records…")).toBeVisible();
    finishRead();
    await expect(page.getByRole("link", { name: "Saved during navigation" })).toBeVisible();
    expect(listRequests).toBe(1);
  } finally {
    finishRead();
    finishWrite();
  }
});

test("a stalled list preload cannot hold two successive saves open", async ({ page }) => {
  let release = () => {};
  const response = new Promise<void>((resolve) => {
    release = resolve;
  });
  const writes: string[] = [];
  let listRequests = 0;

  await page.route("**/api/sample-records", async (route) => {
    listRequests++;
    await response;
    await route.fulfill({ json: { items: records } });
  });
  await page.route("**/api/sample-records/sample-1", (route) => {
    if (route.request().method() !== "PATCH") return route.fulfill({ json: records[0] });
    const title = (route.request().postDataJSON() as { title: string }).title;
    writes.push(title);
    return route.fulfill({ json: { ...records[0], title } });
  });

  try {
    await page.goto("/records/sample-1");
    const list = page.getByRole("link", { name: "All sample records" });
    await Promise.all([page.waitForRequest("**/api/sample-records"), list.hover()]);
    for (const title of ["First save", "Second save"]) {
      await page.getByRole("textbox", { name: "Rename this sample" }).fill(title);
      await page.getByRole("button", { name: "Save name" }).click();
      await expect(page.getByText("Name saved.")).toBeVisible();
      await expect(page).toHaveTitle(title + " | Bulletproof React");
    }
    release();
    await list.click();
    await expect(page.getByRole("link", { name: "Second save" })).toBeVisible();
    expect(writes).toEqual(["First save", "Second save"]);
    expect(listRequests).toBe(1);
  } finally {
    release();
  }
});
