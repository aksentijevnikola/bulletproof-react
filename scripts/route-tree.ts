import { open, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { Generator, getConfig } from "@tanstack/router-generator";

async function cannotWrite(): Promise<never> {
  throw new Error("Generated route drift. Run pnpm route:gen and review the route files and tree.");
}

export async function verifyRouteTree(root: string) {
  const config = getConfig({ tmpDir: root }, root);
  // The generator creates its output directory when missing. Verification requires it to exist.
  if (!(await stat(dirname(config.generatedRouteTree))).isDirectory())
    throw new Error("The route tree's output directory is missing.");

  const generator = new Generator({
    config,
    root,
    fs: {
      async stat(path) {
        const info = await stat(path, { bigint: true });
        return {
          mtimeMs: info.mtimeMs,
          mode: Number(info.mode),
          uid: Number(info.uid),
          gid: Number(info.gid),
        };
      },
      async readFile(path) {
        const file = await open(path, "r").catch((error: NodeJS.ErrnoException) => {
          if (error.code === "ENOENT") return undefined;
          throw error;
        });
        if (!file) return "file-not-existing";
        try {
          return {
            stat: await file.stat({ bigint: true }),
            fileContent: (await file.readFile("utf8")).replaceAll("\r\n", "\n"),
          };
        } finally {
          await file.close();
        }
      },
      writeFile: cannotWrite,
      rename: cannotWrite,
      chmod: cannotWrite,
      chown: cannotWrite,
    },
  });
  await generator.run();
  return generator.getRoutesByFileMap();
}

if (import.meta.main) {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const args = process.argv.slice(2);
  if (args.length === 0) {
    const config = getConfig({ tmpDir: join(root, "node_modules", ".tanstack") }, root);
    await new Generator({ config, root }).run();
  } else if (args.length === 1 && args[0] === "--check") {
    await verifyRouteTree(root);
    console.log("Generated route tree matches the file routes.");
  } else {
    throw new Error("Use pnpm route:gen to generate or pnpm route:check to verify.");
  }
}
