import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

try {
  const [checkedIn, installed] = await Promise.all([
    readFile(new URL("../mocks/mockServiceWorker.js", import.meta.url)),
    readFile(require.resolve("msw/mockServiceWorker.js")),
  ]);

  if (checkedIn.equals(installed)) {
    console.log("Browser worker matches the installed MSW package.");
  } else {
    console.error("MSW browser worker drift. Run pnpm msw:gen and review the output.");
    process.exitCode = 1;
  }
} catch (error) {
  console.error(
    "Could not verify the MSW browser worker. Run pnpm msw:gen after installing dependencies.",
    error,
  );
  process.exitCode = 1;
}
