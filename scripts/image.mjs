import { existsSync, mkdirSync } from "node:fs";
import { dirname, extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const modes = ["query", "favicons", "resize"];
const args = process.argv.slice(2);
const mode = args[0];
const root = fileURLToPath(new URL("..", import.meta.url));
const iconBackground = "#1e1b4b";
const defaultIconSource = "apps/sigma-microbit/public/favicon.svg";
const defaultIconDir = "apps/sigma-microbit/public";

function fail(message, code) {
  console.error("error: " + message);
  process.exit(code || 1);
}
function usage() {
  console.error("usage: node scripts/image.mjs query file");
  console.error("usage: node scripts/image.mjs favicons [source] [out-dir]");
  console.error(
    "usage: node scripts/image.mjs resize in out width height [fit]",
  );
  process.exit(2);
}
if (!modes.includes(mode)) usage();

function insideRepo(file, label) {
  if (!file) usage();
  const target = resolve(root, file);
  const rel = relative(root, target);
  if (!rel || rel === ".." || rel.startsWith(".." + sep)) {
    fail(label + " must be inside the repo: " + file);
  }
  return { target, rel };
}
function refuseProtected(rel, label) {
  const blocked = [".git", "node_modules", "dist", "build"];
  if (rel.split(sep).some((part) => blocked.includes(part))) {
    fail(label + " is in a protected path: " + rel);
  }
}
function requireInput(file) {
  const found = insideRepo(file, "input");
  if (!existsSync(found.target)) fail("input does not exist: " + found.rel);
  return found;
}
function outputPath(file) {
  const found = insideRepo(file, "output");
  refuseProtected(found.rel, "output");
  return found;
}
function ensureParent(file) {
  mkdirSync(dirname(file.target), { recursive: true });
}

async function printMetadata(label, file) {
  const meta = await sharp(file.target).metadata();
  console.log(label + ": " + file.rel);
  console.log("format: " + meta.format);
  console.log("width: " + meta.width);
  console.log("height: " + meta.height);
  console.log("channels: " + meta.channels);
  console.log("has-alpha: " + (meta.hasAlpha ? "yes" : "no"));
  if (meta.space) console.log("space: " + meta.space);
  if (meta.density) console.log("density: " + meta.density);
  return meta;
}
function positiveInteger(value, label) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > 10000) {
    fail(label + " must be a whole number from 1 to 10000", 2);
  }
  return number;
}

async function query() {
  if (args.length !== 2) usage();
  const input = requireInput(args[1]);
  await printMetadata("file", input);
}

async function favicons() {
  if (args.length > 3) usage();
  const source = requireInput(args[1] || defaultIconSource);
  const outDir = insideRepo(args[2] || defaultIconDir, "output directory");
  refuseProtected(outDir.rel, "output directory");
  mkdirSync(outDir.target, { recursive: true });
  const icons = [
    ["favicon-16x16.png", 16],
    ["favicon-32x32.png", 32],
    ["apple-touch-icon.png", 180],
  ];
  await printMetadata("source", source);
  for (const [name, size] of icons) {
    const output = outputPath(outDir.rel + "/" + name);
    ensureParent(output);
    const info = await sharp(source.target)
      .resize(size, size, { fit: "contain", background: iconBackground })
      .flatten({ background: iconBackground })
      .png()
      .toFile(output.target);
    console.log("wrote: " + output.rel + " " + info.width + "x" + info.height);
    console.log("bytes: " + info.size);
  }
}

async function resize() {
  if (args.length < 5 || args.length > 6) usage();
  const input = requireInput(args[1]);
  const output = outputPath(args[2]);
  if (input.target === output.target) fail("output must differ from input");
  if (existsSync(output.target)) fail("output already exists: " + output.rel);
  const width = positiveInteger(args[3], "width");
  const height = positiveInteger(args[4], "height");
  const fit = args[5] || "contain";
  const fits = ["contain", "cover", "fill", "inside", "outside"];
  if (!fits.includes(fit)) fail("fit must be one of " + fits.join(", "), 2);
  const ext = extname(output.rel).toLowerCase();
  const formats = [".png", ".jpg", ".jpeg", ".webp", ".avif"];
  if (!formats.includes(ext)) {
    fail("output extension must be " + formats.join(", "), 2);
  }
  await printMetadata("input", input);
  ensureParent(output);
  let pipeline = sharp(input.target).resize(width, height, { fit });
  if (ext === ".png") pipeline = pipeline.png();
  if (ext === ".jpg" || ext === ".jpeg") pipeline = pipeline.jpeg();
  if (ext === ".webp") pipeline = pipeline.webp();
  if (ext === ".avif") pipeline = pipeline.avif();
  const info = await pipeline.toFile(output.target);
  console.log("wrote: " + output.rel + " " + info.width + "x" + info.height);
  console.log("bytes: " + info.size);
  console.log("fit: " + fit);
}

try {
  if (mode === "query") await query();
  if (mode === "favicons") await favicons();
  if (mode === "resize") await resize();
} catch (error) {
  fail(error.message || String(error));
}
