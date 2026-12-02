import { QueryClient, QueryClientProvider, QueryObserver } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { render } from "vitest-browser-react";

import { getListSampleRecordsQueryKey, getSampleRecord, listSampleRecords } from "@/shared/api";
import { setMockScenario } from "@/shared/mocks";
import { worker } from "@/test/msw-browser";

import { routeTree } from "../routeTree.gen";
import { ThemeProvider } from "../theme-provider";

async function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await render(
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>,
  );
  return { router, queryClient };
}

describe("application routes", () => {
  it("starts on the home page and navigates to the record list", async () => {
    await renderAt("/");
    await expect
      .element(page.getByRole("heading", { name: "Build from a solid foundation" }))
      .toBeVisible();
    await page.getByRole("link", { name: "Sample records" }).click();
    await expect.element(page.getByRole("heading", { name: "Sample records" })).toBeVisible();
    await expect.element(page.getByRole("link", { name: "First sample" })).toBeVisible();
  });

  it("loads a record detail", async () => {
    await renderAt("/records/sample-1");
    await expect.element(page.getByRole("heading", { name: "First sample" })).toBeVisible();
  });

  it("shows an observable route-level pending state", async () => {
    await renderAt("/records");
    await expect
      .element(page.getByRole("status", { name: "Loading sample records" }))
      .toBeVisible();
    await expect.element(page.getByRole("link", { name: "First sample" })).toBeVisible();
  });

  it("sorts the record table by title", async () => {
    await renderAt("/records");
    const title = page.getByRole("button", { name: "Title" });
    const header = page.getByRole("columnheader", { name: "Title" });
    const rows = page.getByRole("row");
    await expect.element(header).not.toHaveAttribute("aria-sort");
    title.element().focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(header).toHaveAttribute("aria-sort", "ascending");
    await expect.element(rows.nth(1).getByRole("link")).toHaveTextContent("First sample");
    await expect.element(rows.nth(2).getByRole("link")).toHaveTextContent("Second sample");
    await userEvent.keyboard(" ");
    await expect.element(header).toHaveAttribute("aria-sort", "descending");
    await expect.element(rows.nth(1).getByRole("link")).toHaveTextContent("Second sample");
    await expect.element(rows.nth(2).getByRole("link")).toHaveTextContent("First sample");
  });

  it("shows a not-found page for an unknown route", async () => {
    await renderAt("/missing");
    await expect.element(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  it("distinguishes a missing sample record from an unknown route", async () => {
    await renderAt("/records/does-not-exist");
    await expect
      .element(page.getByRole("heading", { name: "Sample record unavailable" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("heading", { name: "Page not found" }))
      .not.toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    setMockScenario("empty");
    await renderAt("/records");
    await expect.element(page.getByText("No sample records")).toBeVisible();
  });

  it("shows an API error and a retry action", async () => {
    setMockScenario("server-error");
    await renderAt("/records");
    await expect
      .element(page.getByRole("heading", { name: "This page could not load" }))
      .toBeVisible();
    setMockScenario("success");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect.element(page.getByRole("link", { name: "First sample" })).toBeVisible();
  });

  it("rejects a malformed API response through the generated client", async () => {
    setMockScenario("validation-error");
    await renderAt("/records");
    await expect
      .element(page.getByRole("heading", { name: "This page could not load" }))
      .toBeVisible();
  });

  it.each([
    ["text content type", () => HttpResponse.text("not a record list")],
    ["missing content type", () => new HttpResponse("not a record list")],
  ])("rejects a successful response with %s", async (_label, response) => {
    worker.use(http.get("/api/sample-records", response));
    await renderAt("/records");
    await expect
      .element(page.getByRole("heading", { name: "This page could not load" }))
      .toBeVisible();
  });

  it("rejects an HTTP failure even when its body looks like a valid success", async () => {
    worker.use(
      http.get("/api/sample-records", () => HttpResponse.json({ items: [] }, { status: 503 })),
    );
    await renderAt("/records");
    await expect
      .element(page.getByRole("heading", { name: "This page could not load" }))
      .toBeVisible();
    await expect.element(page.getByText("No sample records")).not.toBeInTheDocument();
  });

  it("reports HTTP status when the error body does not match the success schema", async () => {
    setMockScenario("server-error");
    await expect(listSampleRecords()).rejects.toMatchObject({
      failure: { kind: "http", status: 503 },
    });
  });

  it("cancels an in-flight detail request", async () => {
    let intercepted = () => {};
    let sendResponse = () => {};
    const requestArrived = new Promise<void>((resolve) => {
      intercepted = resolve;
    });
    const responseReleased = new Promise<void>((resolve) => {
      sendResponse = resolve;
    });
    worker.use(
      http.get("/api/sample-records/sample-1", async () => {
        intercepted();
        await responseReleased;
        return HttpResponse.error();
      }),
    );

    const controller = new AbortController();
    const reason = new DOMException("Canceled after interception", "AbortError");
    const request = getSampleRecord("sample-1", { signal: controller.signal });
    const canceled = expect(request).rejects.toBe(reason);
    try {
      await requestArrived;
      controller.abort(reason);
      await canceled;
    } finally {
      sendResponse();
    }
  });

  it("recovers from a transient mock failure on retry", async () => {
    setMockScenario("retry-once");
    await renderAt("/records");
    await expect
      .element(page.getByRole("heading", { name: "This page could not load" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect.element(page.getByRole("link", { name: "First sample" })).toBeVisible();
  });

  it("renames a record and refreshes the visible detail", async () => {
    await renderAt("/records/sample-1");
    const title = page.getByRole("textbox", { name: "Rename this sample" });
    await title.fill("Renamed sample");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect.element(page.getByRole("button", { name: "Saving…" })).toBeDisabled();
    await expect.element(page.getByRole("heading", { name: "Renamed sample" })).toBeVisible();
  });

  it.each(["failed", "canceled"])(
    "keeps a save when an overlapping list read is %s",
    async (end) => {
      const { queryClient } = await renderAt("/records/sample-1");
      const title = page.getByRole("textbox", { name: "Rename this sample" });
      const queryKey = getListSampleRecordsQueryKey();
      const cachedList = await listSampleRecords();
      queryClient.setQueryData(queryKey, cachedList);

      let failRead = () => {};
      let finishRead = () => {};
      const read = new Promise<typeof cachedList>((resolve, reject) => {
        failRead = () => reject(new Error("List unavailable"));
        finishRead = () => resolve(cachedList);
      });
      const refetch = queryClient.fetchQuery({ queryKey, queryFn: () => read });
      // Observe either outcome before the test releases the read or cancels it.
      const settled = refetch.catch(() => undefined);
      try {
        await title.fill("Saved independently");
        await page.getByRole("button", { name: "Save name" }).click();
        await expect.element(page.getByText("Name saved.")).toBeVisible();
        if (end === "canceled") await queryClient.cancelQueries({ queryKey, exact: true });
        failRead();
        await settled;

        await expect
          .element(page.getByRole("heading", { name: "Saved independently" }))
          .toBeVisible();
        expect(queryClient.getQueryData(queryKey)).toMatchObject({
          items: [{ id: "sample-1", title: "Saved independently" }, cachedList.items[1]],
        });
      } finally {
        finishRead();
        await settled;
      }
    },
  );

  it("keeps a newer list response when it replaces the read that overlapped a save", async () => {
    const { queryClient } = await renderAt("/records/sample-1");
    const title = page.getByRole("textbox", { name: "Rename this sample" });
    const queryKey = getListSampleRecordsQueryKey();
    const cachedList = await listSampleRecords();
    const newerTitle = "Current server title";
    const newerList = {
      items: cachedList.items.map((item) =>
        item.id === "sample-1" ? { ...item, title: newerTitle } : item,
      ),
    };
    queryClient.setQueryData(queryKey, cachedList);

    let requests = 0;
    let finishFirstRead = () => {};
    const firstRead = new Promise<typeof cachedList>((resolve) => {
      finishFirstRead = () => resolve(cachedList);
    });
    const observer = new QueryObserver(queryClient, {
      queryKey,
      queryFn: () => (++requests === 1 ? firstRead : Promise.resolve(newerList)),
    });
    const overlapping = observer.refetch();
    try {
      await title.fill("Saved title");
      await page.getByRole("button", { name: "Save name" }).click();
      await expect.element(page.getByText("Name saved.")).toBeVisible();
      expect(queryClient.getQueryData(queryKey)).toMatchObject({
        items: [{ id: "sample-1", title: "Saved title" }, cachedList.items[1]],
      });

      await observer.refetch();
      await overlapping;
      expect(requests).toBe(2);
      expect(queryClient.getQueryData(queryKey)).toEqual(newerList);
    } finally {
      finishFirstRead();
      await overlapping;
    }
  });

  it("rejects an invalid mutation response without showing a false success", async () => {
    worker.use(
      http.patch("/api/sample-records/:recordId", () => HttpResponse.text("not a record")),
    );
    await renderAt("/records/sample-1");
    const title = page.getByRole("textbox", { name: "Rename this sample" });
    await title.fill("Unconfirmed name");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect.element(page.getByText("Could not save the name. Try again.")).toBeVisible();
    await expect.element(page.getByRole("heading", { name: "First sample" })).toBeVisible();
  });

  it("rejects a validly shaped rename response for a different record", async () => {
    worker.use(
      http.patch("/api/sample-records/:recordId", () =>
        HttpResponse.json({
          id: "wrong-record",
          title: "Unconfirmed",
          summary: "Other",
          status: "ready",
        }),
      ),
    );
    await renderAt("/records/sample-1");
    const title = page.getByRole("textbox", { name: "Rename this sample" });
    await title.fill("Unconfirmed");
    await page.getByRole("button", { name: "Save name" }).click();
    await expect
      .element(page.getByRole("alert"))
      .toHaveTextContent("Could not save the name. Try again.");
    await expect.element(page.getByRole("heading", { name: "First sample" })).toBeVisible();
    await expect.element(title).toHaveValue("Unconfirmed");
  });

  it("describes an untouched invalid title on submit and sends no mutation", async () => {
    let writes = 0;
    worker.use(
      http.get("/api/sample-records/:recordId", () =>
        HttpResponse.json({ id: "sample-1", title: " ", summary: "Summary", status: "ready" }),
      ),
      http.patch("/api/sample-records/:recordId", () => {
        writes++;
        return HttpResponse.error();
      }),
    );
    await renderAt("/records/sample-1");
    const title = page.getByRole("textbox", { name: "Rename this sample" });
    await page.getByRole("button", { name: "Save name" }).click();
    await expect.element(page.getByText("Enter a title")).toBeVisible();
    await expect.element(title).toBeInvalid();
    await expect.element(title).toHaveAccessibleDescription("Enter a title");
    expect(writes).toBe(0);
  });

  it("supports keyboard navigation through the primary links", async () => {
    await renderAt("/");
    const records = page.getByRole("link", { name: "Sample records" });
    records.element().focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(page.getByRole("heading", { name: "Sample records" })).toBeVisible();
    await expect.element(records).toHaveAttribute("aria-current", "page");
  });
});
