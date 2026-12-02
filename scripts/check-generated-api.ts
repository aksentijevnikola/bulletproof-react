import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { resolveLocalBin } from "./local-bin.ts";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const generatedRoot = join(projectRoot, "src/shared/api/generated");

async function fileMap(root: string): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    const path = join(entry.parentPath, entry.name);
    const name = relative(root, path).split(sep).join("/");
    if (!entry.isFile()) throw new Error(`Expected a regular file: ${name}`);
    const content = await readFile(path, "utf8");
    files.set(name, content.replaceAll("\r\n", "\n"));
  }
  return files;
}

async function compareFiles(temporaryRoot: string): Promise<number> {
  const expected = await fileMap(temporaryRoot);
  if (expected.size === 0) throw new Error("Orval produced no files.");

  const actual = await fileMap(generatedRoot).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return new Map<string, string>();
  });
  const names = [...new Set([...expected.keys(), ...actual.keys()])].sort();
  const differences = names.flatMap((name) => {
    const before = actual.get(name);
    const after = expected.get(name);
    if (before === undefined) return [`  missing: ${name}`];
    if (after === undefined) return [`  unexpected: ${name}`];
    if (before === after) return [];

    const beforeLines = before.split("\n");
    const afterLines = after.split("\n");
    const firstDifference = beforeLines.findIndex((line, index) => line !== afterLines[index]);
    const line = firstDifference === -1 ? beforeLines.length + 1 : firstDifference + 1;
    return [`  modified: ${name}:${line}`];
  });

  if (differences.length > 0) {
    console.error(
      "Generated API drift:\n%s\nRun pnpm api:gen and review the output.",
      differences.join("\n"),
    );
    return 1;
  }

  console.log("Generated API matches the OpenAPI contract.");
  return 0;
}

try {
  const orval = resolveLocalBin("orval", "orval");
  const temporaryRoot = await mkdtemp(join(tmpdir(), "bulletproof-api-check-"));
  try {
    const generated = spawnSync(process.execPath, [orval, "--config", "orval.config.ts"], {
      cwd: projectRoot,
      stdio: "inherit",
      env: { ...process.env, ORVAL_CHECK_OUTPUT_DIR: temporaryRoot },
    });
    if (generated.error) throw generated.error;
    if (generated.signal) throw new Error(`Orval terminated by ${generated.signal}.`);

    process.exitCode =
      generated.status === 0 ? await compareFiles(temporaryRoot) : (generated.status ?? 1);
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
} catch (error) {
  console.error(
    "Could not check the generated API. Verify the pinned Orval install and configuration.",
    error,
  );
  process.exitCode = 1;
}
