import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

await test("API drift checker works in a clean fixture with spaces in its path", async (context) => {
  const root = await mkdtemp(join(tmpdir(), "bulletproof api fixture "));
  context.after(() => rm(root, { recursive: true, force: true }));

  const scripts = join(root, "scripts");
  const temp = join(root, "temp output");
  const generated = join(root, "src/shared/api/generated");
  const packageRoot = join(root, "node_modules/orval");
  const cli = join(packageRoot, "fake cli.mjs");
  const checkedIn = join(generated, "sample.ts");

  await Promise.all(
    [scripts, temp, join(generated, "schemas"), packageRoot].map((path) =>
      mkdir(path, { recursive: true }),
    ),
  );
  for (const script of ["check-generated-api.ts", "local-bin.ts"]) {
    await copyFile(new URL(script, import.meta.url), join(scripts, script));
  }
  await writeFile(join(root, "package.json"), JSON.stringify({ type: "module" }));
  await writeFile(
    join(packageRoot, "package.json"),
    JSON.stringify({ bin: { orval: "fake cli.mjs" } }),
  );

  async function run() {
    const result = spawnSync(process.execPath, [join(scripts, "check-generated-api.ts")], {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, TMP: temp, TEMP: temp, TMPDIR: temp },
    });
    assert.ifError(result.error);
    assert.deepEqual(await readdir(temp), [], "temporary generator output must be removed");
    return result;
  }

  await context.test("reports a missing CLI executable", async () => {
    const result = await run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Could not check the generated API/);
    assert.match(result.stderr, /fake cli\.mjs/);
  });

  await context.test("propagates a generator failure and cleans partial output", async () => {
    await writeFile(
      cli,
      `import { writeFileSync } from "node:fs";
import { join } from "node:path";
writeFileSync(join(process.env.ORVAL_CHECK_OUTPUT_DIR, "partial.ts"), "partial");
console.error("fixture generation failed");
process.exitCode = 27;`,
    );
    const result = await run();
    assert.equal(result.status, 27);
    assert.match(result.stderr, /fixture generation failed/);
  });

  await context.test(
    "reports missing, unexpected and truncated files with relative paths",
    async () => {
      await writeFile(
        cli,
        `import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
assert.deepEqual(process.argv.slice(2), ["--config", "orval.config.ts"]);
const directory = process.env.ORVAL_CHECK_OUTPUT_DIR;
mkdirSync(join(directory, "schemas"));
writeFileSync(join(directory, "schemas", "body.ts"), "schema\\n");
writeFileSync(join(directory, "sample.ts"), "first\\nsecond\\n");`,
      );
      await writeFile(checkedIn, "first");
      const unexpected = join(generated, "old.ts");
      await writeFile(unexpected, "");
      const result = await run();
      assert.equal(result.status, 1);
      assert.match(result.stderr, /missing: schemas\/body\.ts/);
      assert.match(result.stderr, /unexpected: old\.ts/);
      assert.match(result.stderr, /modified: sample\.ts:2/);
      assert.equal(await readFile(checkedIn, "utf8"), "first");
      await rm(unexpected);
    },
  );

  await context.test("accepts identical content with CRLF checkout line endings", async () => {
    await writeFile(checkedIn, "first\r\nsecond\r\n");
    await writeFile(join(generated, "schemas/body.ts"), "schema\r\n");
    const result = await run();
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Generated API matches/);
  });
});
