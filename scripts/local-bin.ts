import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

const require = createRequire(import.meta.url);

export function resolveLocalBin(packageName: string, executable: string): string {
  const manifestPath = require.resolve(`${packageName}/package.json`);
  const manifest = require(manifestPath) as { bin?: Record<string, string> };
  const bin = manifest.bin?.[executable];
  if (!bin) throw new Error(`${packageName} does not declare the ${executable} executable.`);
  return require.resolve(resolve(dirname(manifestPath), bin));
}
