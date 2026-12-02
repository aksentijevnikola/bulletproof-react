import { readdir } from "node:fs/promises";
import { basename } from "node:path";

const dist = new URL("../dist/", import.meta.url);
const entries = await readdir(dist, { recursive: true });
const forbidden = entries.filter(
  (entry) =>
    basename(entry).toLowerCase() === "mockserviceworker.js" ||
    entry.toLowerCase().endsWith(".map"),
);

if (forbidden.length) {
  console.error(`Development files in production output:\n${forbidden.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log("Production output has no development worker or source maps.");
}
