import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

await test("production asset check accepts the shell and rejects nested development artifacts", async (context) => {
  const fixture = await mkdtemp(join(tmpdir(), "bulletproof assets "));
  context.after(() => rm(fixture, { recursive: true, force: true }));
  const assets = join(fixture, "dist", "assets");
  const scripts = join(fixture, "scripts");
  const checker = join(scripts, "check-production-assets.ts");
  await Promise.all([mkdir(assets, { recursive: true }), mkdir(scripts)]);
  await copyFile(new URL("./check-production-assets.ts", import.meta.url), checker);
  await writeFile(join(assets, "index.js"), "");

  function run() {
    const result = spawnSync(process.execPath, [checker], { cwd: fixture, encoding: "utf8" });
    assert.ifError(result.error);
    return result;
  }

  assert.equal(run().status, 0);
  await Promise.all([
    writeFile(join(assets, "index.js.map"), ""),
    writeFile(join(assets, "mockServiceWorker.js"), ""),
  ]);
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /index\.js\.map/);
  assert.match(result.stderr, /mockServiceWorker\.js/);
});
