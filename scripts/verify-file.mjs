import { existsSync, readFileSync, statSync } from "node:fs";
import { relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { contentLineLimit, lineLengthLimit } from "./limits.mjs";
import { payloadLineLimit } from "./limits.mjs";

const args = process.argv.slice(2);
const file = args[0];
const tailCount = args[1] === undefined ? 12 : Number(args[1]);

function fail(message, code) {
  console.error("error: " + message);
  process.exit(code || 1);
}

if (!file) {
  console.error("usage: node scripts/verify-file.mjs file [tail]");
  process.exit(2);
}
if (!Number.isInteger(tailCount) || tailCount < 0 || tailCount > 100) {
  fail("tail must be a whole number from 0 to 100", 2);
}
const root = fileURLToPath(new URL("..", import.meta.url));
const target = resolve(root, file);
const rel = relative(root, target);
if (!rel || rel === ".." || rel.startsWith(".." + sep)) {
  fail("target must be a file inside the repo");
}
if (!existsSync(target)) fail("target does not exist: " + rel);
const text = readFileSync(target, "utf8");
if (text.includes("\0")) fail("binary file: " + rel);
const lines = text.split("\n");
const finalNewline = text === "" || text.endsWith("\n");
if (lines.at(-1) === "") lines.pop();

const found = { trailing: [], tabs: [], placeholders: [], geosigma: [] };
let maxLength = 0;
let maxAt = 0;
lines.forEach((line, index) => {
  const n = index + 1;
  if (line.length > maxLength) {
    maxLength = line.length;
    maxAt = n;
  }
  if (line.endsWith(" ") || line.endsWith("\t")) found.trailing.push(n);
  if (line.includes("\t")) found.tabs.push(n);
  const marks = ["STRIP" + "PED", "PLACE" + "HOLDER"];
  if (marks.some((word) => line.includes(word))) found.placeholders.push(n);
  const stale = ["GeoSigma", "geosigma", "GEOSIGMA"];
  if (stale.some((word) => line.includes(word))) found.geosigma.push(n);
});
console.log("file: " + rel);
console.log("bytes: " + statSync(target).size);
console.log("lines: " + lines.length);
console.log("max-line: " + maxAt + " " + maxLength);
console.log("final-newline: " + (finalNewline ? "yes" : "no"));
console.log("crlf-count: " + (text.split("\r\n").length - 1));
console.log(
  "trailing-whitespace-lines: " + (found.trailing.join(",") || "none"),
);
console.log("tab-lines: " + (found.tabs.join(",") || "none"));
console.log("placeholder-lines: " + (found.placeholders.join(",") || "none"));
console.log("geosigma-lines: " + (found.geosigma.join(",") || "none"));
console.log("limits: payload " + payloadLineLimit);
console.log("content limit: " + contentLineLimit);
console.log("line limit: " + lineLengthLimit);
const tailStart = Math.max(0, lines.length - tailCount);
for (let i = tailStart; tailCount > 0 && i < lines.length; i += 1) {
  console.log(i + 1 + ": " + lines[i]);
}
if (found.placeholders.length > 0) process.exit(1);
