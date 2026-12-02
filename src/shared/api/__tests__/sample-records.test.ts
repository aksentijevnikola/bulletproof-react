import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vite-plus/test";

import { env } from "@/shared/config";
import { server } from "@/test/msw-node";

import { requireResponseStatus } from "../fetch-api";
import { ApiError, getSampleRecord, listSampleRecords, renameSampleRecord } from "../index";

const recordsUrl = `${env.VITE_API_BASE_URL}/api/sample-records`;
const sample = { id: "sample-1", title: "First sample", summary: "Summary", status: "ready" };

describe("sample API transport", () => {
  it.each(["application/json", "application/JSON; charset=utf-8", "application/vnd.sample+json"])(
    "decodes and validates %s",
    async (contentType) => {
      server.use(
        http.get(recordsUrl, () =>
          HttpResponse.json({ items: [sample] }, { headers: { "Content-Type": contentType } }),
        ),
      );
      await expect(listSampleRecords()).resolves.toEqual({ items: [sample] });
    },
  );

  it.each([
    ["validation", () => HttpResponse.json({ items: [{ id: 1 }] })],
    ["decoding", () => new HttpResponse("{", { headers: { "Content-Type": "application/json" } })],
    ["decoding", () => new HttpResponse(null, { headers: { "Content-Type": "application/json" } })],
    ["content-type", () => HttpResponse.text('{"items":[]}')],
    ["content-type", () => new HttpResponse(null)],
    [
      "content-type",
      () =>
        new HttpResponse('{"items":[]}', { headers: { "Content-Type": "application/notjson" } }),
    ],
  ])("classifies an invalid success as %s", async (kind, response) => {
    server.use(http.get(recordsUrl, response));
    await expect(listSampleRecords()).rejects.toMatchObject({ failure: { kind } });
  });

  it.each([201, 204])("rejects undocumented success status %i", async (status) => {
    server.use(http.get(recordsUrl, () => new HttpResponse(null, { status })));
    await expect(listSampleRecords()).rejects.toMatchObject({
      failure: { kind: "unexpected-status", status },
    });
  });

  it("can check a documented bodyless response without attempting JSON decoding", () => {
    expect(() => requireResponseStatus(new Response(null, { status: 204 }), 204)).not.toThrow();
  });

  it.each([400, 401, 403, 404, 429, 500, 503])("retains HTTP status %i", async (status) => {
    server.use(http.get(recordsUrl, () => HttpResponse.json({ error: "unexpected" }, { status })));
    await expect(listSampleRecords()).rejects.toMatchObject({ failure: { kind: "http", status } });
  });

  it.each([
    () => new HttpResponse("{", { status: 503, headers: { "Content-Type": "application/json" } }),
    () => HttpResponse.text("service unavailable", { status: 503 }),
    () => new HttpResponse(null, { status: 503 }),
  ])("keeps status independently of the error body %#", async (response) => {
    server.use(http.get(recordsUrl, response));
    await expect(listSampleRecords()).rejects.toMatchObject({
      failure: { kind: "http", status: 503 },
    });
  });

  it("normalizes a network failure", async () => {
    server.use(http.get(recordsUrl, () => HttpResponse.error()));
    const result = listSampleRecords();
    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({ failure: { kind: "network" } });
  });

  it("preserves the native cancellation reason before issuing a request", async () => {
    const reason = new Error("Stopped by caller");
    let requests = 0;
    server.use(
      http.get(recordsUrl, () => {
        requests++;
        return HttpResponse.json({ items: [] });
      }),
    );
    await expect(listSampleRecords({ signal: AbortSignal.abort(reason) })).rejects.toBe(reason);
    expect(requests).toBe(0);
  });

  it.each(["GET", "PATCH"])("rejects a %s response for a different record", async (method) => {
    server.use(
      http[method === "GET" ? "get" : "patch"](`${recordsUrl}/sample-1`, () =>
        HttpResponse.json({ ...sample, id: "other-record" }),
      ),
    );
    const operation =
      method === "GET" ? getSampleRecord("sample-1") : renameSampleRecord("sample-1", "Updated");
    await expect(operation).rejects.toMatchObject({ failure: { kind: "validation" } });
  });

  it.each([
    ["two words", "two%20words"],
    ["世界", "%E4%B8%96%E7%95%8C"],
    ["a/b", "a%2Fb"],
    ["?query#fragment%", "%3Fquery%23fragment%25"],
    ["%2F", "%252F"],
    ["%2e", "%252e"],
    ["//other.test/path", "%2F%2Fother.test%2Fpath"],
  ])("encodes the raw identifier %s once in GET and PATCH", async (id, encoded) => {
    const expectedPath = `${recordsUrl}/${encoded}`;
    const calls: { method: string; url: string; body?: unknown }[] = [];
    server.use(
      http.get(expectedPath, ({ request }) => {
        calls.push({ method: request.method, url: request.url });
        return HttpResponse.json({ ...sample, id });
      }),
      http.patch(expectedPath, async ({ request }) => {
        calls.push({ method: request.method, url: request.url, body: await request.json() });
        return HttpResponse.json({ ...sample, id, title: "Updated" });
      }),
    );
    await expect(getSampleRecord(id)).resolves.toMatchObject({ id });
    await expect(renameSampleRecord(id, "Updated")).resolves.toMatchObject({
      id,
      title: "Updated",
    });
    expect(calls).toEqual([
      { method: "GET", url: expectedPath },
      { method: "PATCH", url: expectedPath, body: { title: "Updated" } },
    ]);
  });

  it.each(["", ".", "..", "\uD800"])(
    "rejects an invalid identifier before Fetch %#",
    async (id) => {
      await expect(getSampleRecord(id)).rejects.toMatchObject({ failure: { kind: "identifier" } });
      await expect(renameSampleRecord(id, "Updated")).rejects.toMatchObject({
        failure: { kind: "identifier" },
      });
    },
  );

  it("isolates runtime handlers across overlapping Node requests", async () => {
    const respondWith = server.boundary(async (status: number) => {
      server.use(http.get(recordsUrl, () => HttpResponse.json({}, { status })));
      await expect(listSampleRecords()).rejects.toMatchObject({
        failure: { kind: "http", status },
      });
    });

    await Promise.all([respondWith(401), respondWith(429)]);
  });
});
