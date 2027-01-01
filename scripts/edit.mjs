import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { renameSync, writeFileSync } from "node:fs";
import { basename, dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { contentLineLimit, lineLengthLimit } from "./limits.mjs";
import { payloadLineLimit } from "./limits.mjs";

const modes = ["append", "create", "insert", "replace", "delete"];
const args = process.argv.slice(2);
const mode = args[0];
const file = args[1];

function fail(message, code) {
  console.error("error: " + message);
  process.exit(code || 1);
}

if (!modes.includes(mode) || !file) {
  console.error("usage: node scripts/edit.mjs mode file [a] [b]");
  console.error("modes: create append insert replace delete");
  process.exit(2);
}

const root = fileURLToPath(new URL("..", import.meta.url));
const target = resolve(root, file);
const rel = relative(root, target);
if (!rel || rel === ".." || rel.startsWith(".." + sep)) {
  fail("target must be a file inside the repo");
}
const parts = rel.split(sep);
const blocked = [".git", "node_modules", "dist", "build"];
if (parts.some((part) => blocked.includes(part))) {
  fail("protected path: " + rel);
}
if (rel.endsWith(".hex")) fail("refusing to edit hex file: " + rel);
if (basename(rel) === "package-lock.json") {
  fail("edit package.json and run npm install instead");
}
if (mode === "create" && existsSync(target)) {
  fail("create target already exists: " + rel);
}
if (mode !== "create" && !existsSync(target)) {
  fail("target does not exist: " + rel);
}

function linesOf(text) {
  if (text === "") return [];
  const body = text.endsWith("\n") ? text.slice(0, -1) : text;
  return body.split("\n");
}

const beforeText = mode === "create" ? "" : readFileSync(target, "utf8");
const inputText = mode === "delete" ? "" : readFileSync(0, "utf8");
if (beforeText.includes("\0") || inputText.includes("\0")) {
  fail("binary content is not editable here");
}
if (beforeText.includes("\r") || inputText.includes("\r")) {
  fail("CRLF content: convert to LF in a separate change");
}
const before = linesOf(beforeText);
const input = linesOf(inputText);
if (mode !== "delete" && input.length === 0) {
  fail("empty payload for mode " + mode);
}
if (input.length > contentLineLimit) {
  fail("payload exceeds content limit " + contentLineLimit);
}
const longInput = input.findIndex((line) => line.length > lineLengthLimit);
if (longInput !== -1) {
  fail("payload line " + (longInput + 1) + " exceeds line limit");
}

function wholeNumber(value, label) {
  const number = Number(value);
  if (!Number.isInteger(number)) fail(label + " must be a whole number");
  return number;
}

let start = 0;
let end = 0;
if (mode === "insert") {
  start = wholeNumber(args[2], "insert after");
  if (start < 0 || start > before.length) {
    fail("insert after must be 0 to " + before.length);
  }
}
if (mode === "replace" || mode === "delete") {
  start = wholeNumber(args[2], "start line");
  end = wholeNumber(args[3], "end line");
  if (start < 1 || end < start || end > before.length) {
    fail("range must be within 1 to " + before.length);
  }
}
let after;
let first;
let last;
if (mode === "create") {
  after = input;
  first = 1;
  last = input.length;
} else if (mode === "append") {
  after = before.concat(input);
  first = before.length + 1;
  last = after.length;
} else if (mode === "insert") {
  after = before.slice(0, start).concat(input, before.slice(start));
  first = start + 1;
  last = start + input.length;
} else if (mode === "replace") {
  after = before.slice(0, start - 1).concat(input, before.slice(end));
  first = start;
  last = start + input.length - 1;
} else {
  after = before.slice(0, start - 1).concat(before.slice(end));
  first = Math.max(1, start - 2);
  last = Math.min(after.length, start + 2);
}

mkdirSync(dirname(target), { recursive: true });
const temp = target + ".edit-tmp-" + process.pid;
writeFileSync(temp, after.join("\n") + "\n");
renameSync(temp, target);
function linesMatching(words) {
  const found = [];
  after.forEach((line, index) => {
    if (words.some((word) => line.includes(word))) found.push(index + 1);
  });
  return found;
}
const placeholders = linesMatching(["STRIPPED", "PLACEHOLDER"]);
const geosigma = linesMatching(["GeoSigma", "geosigma", "GEOSIGMA"]);
let maxLength = 0;
let maxAt = 0;
after.forEach((line, index) => {
  if (line.length > maxLength) {
    maxLength = line.length;
    maxAt = index + 1;
  }
});
console.log("file: " + rel + " mode: " + mode);
console.log("lines: " + before.length + " to " + after.length);
console.log("changed: " + first + " to " + last);
console.log("max-line: " + maxAt + " " + maxLength);
console.log("limits: payload " + payloadLineLimit);
console.log("content limit: " + contentLineLimit);
console.log("line limit: " + lineLengthLimit);
console.log("content-lines: " + input.length);
console.log("payload-lines-estimate: " + (input.length + 2));
console.log("placeholder-lines: " + (placeholders.join(",") || "none"));
console.log("geosigma-lines: " + (geosigma.join(",") || "none"));
const shownLast = Math.min(last, first + 41);
for (let n = first; n <= shownLast; n += 1) {
  console.log(n + ": " + after[n - 1]);
}
if (shownLast < last) console.log("range truncated at " + shownLast);
