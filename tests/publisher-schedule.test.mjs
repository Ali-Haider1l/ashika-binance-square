import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("publisher runs six times daily on Bangladesh time using UTC cron", () => {
  const workflow = fs.readFileSync(new URL("../.github/workflows/publish.yml", import.meta.url), "utf8");
  assert.match(workflow, /cron:\s*["']0 0,3,6,9,12,15 \* \* \*["']/);
  assert.doesNotMatch(workflow, /timezone:/);
  assert.doesNotMatch(workflow, /^\s*push:/m);
});

test("publisher retains a six-post daily cap and one post per run", () => {
  const workflow = fs.readFileSync(new URL("../.github/workflows/publish.yml", import.meta.url), "utf8");
  assert.match(workflow, /MAX_POSTS_PER_DAY:\s*["']6["']/);
  assert.match(workflow, /Publish one verified queue item/);
});
