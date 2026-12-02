import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { Generator, getConfig } from "@tanstack/router-generator";

import { verifyRouteTree } from "./route-tree.ts";

const route = (id: string) =>
  `import { createFileRoute } from "@tanstack/react-router";\nexport const Route = createFileRoute("${id}")({});\n`;

for (const change of ["none", "addition", "deletion", "route path", "missing tree"]) {
  await test(`route-tree verification with ${change}`, async () => {
    const root = await mkdtemp(join(tmpdir(), "bulletproof-routes-"));
    try {
      const config = getConfig({ tmpDir: join(root, "tmp"), disableLogging: true }, root);
      await mkdir(config.routesDirectory, { recursive: true });
      await writeFile(
        join(config.routesDirectory, "__root.ts"),
        'import { createRootRoute } from "@tanstack/react-router";\nexport const Route = createRootRoute({});\n',
      );
      const home = join(config.routesDirectory, "index.ts");
      await writeFile(home, route("/"));
      await new Generator({ config, root }).run();
      const tree = await readFile(config.generatedRouteTree);

      if (change === "addition")
        await writeFile(join(config.routesDirectory, "extra.ts"), route("/extra"));
      if (change === "deletion") await unlink(home);
      if (change === "route path") await writeFile(home, route("/wrong"));
      if (change === "missing tree") await unlink(config.generatedRouteTree);

      if (change === "none") await verifyRouteTree(root);
      else await assert.rejects(verifyRouteTree(root), /Generated route drift/);

      if (change === "missing tree")
        await assert.rejects(readFile(config.generatedRouteTree), { code: "ENOENT" });
      else assert.deepEqual(await readFile(config.generatedRouteTree), tree);
      if (change === "route path") assert.equal(await readFile(home, "utf8"), route("/wrong"));
    } finally {
      await rm(root, { recursive: true });
    }
  });
}
