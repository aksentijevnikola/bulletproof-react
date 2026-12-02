import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { resolveLocalBin } from "./local-bin.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

if (process.env.VP_GIT_HOOKS === "0") {
  process.stdout.write("Git hooks skipped by VP_GIT_HOOKS=0.\n");
} else if (!existsSync(resolve(root, ".git"))) {
  process.stdout.write("No Git checkout found; hook setup skipped.\n");
} else {
  try {
    const vp = resolveLocalBin("vite-plus", "vp");
    const result = spawnSync(process.execPath, [vp, "hooks", "enable"], {
      cwd: root,
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    if (result.signal) throw new Error(`Vite+ terminated by ${result.signal}.`);
    process.exitCode = result.status ?? 1;
  } catch (error) {
    console.error("Could not enable Vite+ hooks. Verify the pinned Vite+ installation.", error);
    process.exitCode = 1;
  }
}
