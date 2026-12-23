import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { sanitizePost } from "./post-policy.mjs";

const root = process.cwd();
const pendingDir = path.join(root, "queue", "pending");
const publishedRoot = path.join(root, "queue", "published");
const skillRoot = process.env.BINANCE_SKILL_DIR || path.join(root, ".binance-skills", "skills", "binance", "square-post");
const key = process.env.BINANCE_SQUARE_OPENAPI_KEY;
const maxPerDay = Number.parseInt(process.env.MAX_POSTS_PER_DAY || "3", 10);
const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));
const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const todayDir = path.join(publishedRoot, date);

function fail(message) {
  console.error(message);
  process.exit(1);
}
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", stdio: "inherit", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited with status ${result.status}`);
}
function requiredString(value, name) {
  if (typeof value !== "string" || !value.trim()) fail(`Missing required field: ${name}`);
  return value;
}
function repoPath(relativePath, name) {
  requiredString(relativePath, name);
  const resolved = path.resolve(root, relativePath);
  if (!resolved.startsWith(root + path.sep) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    fail(`Invalid or missing ${name} file: ${relativePath}`);
  }
  return resolved;
}

if (!key) fail("Missing BINANCE_SQUARE_OPENAPI_KEY GitHub Actions secret.");
if (!Number.isInteger(maxPerDay) || maxPerDay < 1 || maxPerDay > 10) fail("MAX_POSTS_PER_DAY must be an integer from 1 to 10.");
if (!fs.existsSync(pendingDir)) fail("queue/pending folder is missing.");
if (!fs.existsSync(path.join(skillRoot, "scripts"))) fail("Official Binance Square skill scripts were not found.");

fs.mkdirSync(todayDir, { recursive: true });
const alreadyPublished = fs.readdirSync(todayDir).filter((f) => f.endsWith(".json")).length;
if (alreadyPublished >= maxPerDay) {
  console.log(`Daily safety cap reached (${alreadyPublished}/${maxPerDay}). Nothing will be published.`);
  process.exit(0);
}

const candidates = fs.readdirSync(pendingDir).filter((f) => f.endsWith(".json")).sort();
if (candidates.length === 0) {
  console.log("No pending posts. Nothing to publish.");
  process.exit(0);
}

const filename = candidates[0];
const sourceFile = path.join(pendingDir, filename);
let item;
try {
  item = JSON.parse(fs.readFileSync(sourceFile, "utf8"));
} catch {
  fail(`Invalid JSON in ${filename}; nothing was published.`);
}
if (item.verified !== true) fail(`${filename}: verified must be true. Nothing was published.`);
if (!Array.isArray(item.sources) || item.sources.length < 1 || item.sources.some((s) => typeof s !== "string" || !/^https?:\/\//i.test(s))) {
  fail(`${filename}: include at least one valid http(s) source URL. Nothing was published.`);
}
requiredString(item.factCheckNotes, "factCheckNotes");
item = sanitizePost(item);
const text = requiredString(item.text, "text");
if (item.type === "article") requiredString(item.title, "title");
if (!text.trim()) fail(`${filename}: post text is empty after removing links. Nothing was published.`);
if (item.type === "article" && !item.title.trim()) fail(`${filename}: article title is empty after removing links. Nothing was published.`);

const scripts = path.join(skillRoot, "scripts");
let script;
let args;
switch (item.type) {
  case "text":
    script = path.join(scripts, "post-text.mjs");
    args = ["--text", text];
    break;
  case "article": {
    const title = requiredString(item.title, "title");
    if (item.cover) {
      const cover = repoPath(item.cover, "cover");
      script = path.join(scripts, "post-image.mjs");
      args = ["--title", title, "--cover", cover, "--text", text];
    } else {
      script = path.join(scripts, "post-text.mjs");
      args = ["--title", title, "--text", text];
    }
    break;
  }
  case "image": {
    if (!Array.isArray(item.images) || item.images.length < 1 || item.images.length > 4) fail("Image posts require 1 to 4 image paths.");
    const images = item.images.map((p, i) => repoPath(p, `images[${i}]`));
    script = path.join(scripts, "post-image.mjs");
    args = ["--text", text, "--images", images.join(",")];
    break;
  }
  case "video": {
    const video = repoPath(item.video, "video");
    if (typeof item.duration !== "number" || item.duration <= 0) fail("Video posts require a positive duration in seconds.");
    script = path.join(scripts, "post-video.mjs");
    args = ["--video", video, "--duration", String(item.duration), "--text", text];
    break;
  }
  default:
    fail(`Unsupported post type: ${item.type}`);
}
if (!fs.existsSync(script)) fail(`Official publisher script missing: ${script}`);

console.log(`Publishing one approved ${item.type} item: ${filename}`);
run("node", [script, ...args], {
  env: { ...process.env, BINANCE_SQUARE_OPENAPI_KEY: key }
});

// Only mark the item as published after the official publisher exits successfully.
const destination = path.join(todayDir, filename);
if (fs.existsSync(destination)) fail("A published record with this filename already exists; refusing to overwrite.");
fs.renameSync(sourceFile, destination);
console.log(`Published successfully and moved queue item to queue/published/${date}/${filename}`);
