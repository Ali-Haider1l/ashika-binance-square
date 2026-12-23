import test from "node:test";
import assert from "node:assert/strict";
import { stripPublicLinks, sanitizePost } from "../scripts/post-policy.mjs";

test("removes direct URLs, www links and bare domains", () => {
  assert.equal(stripPublicLinks("Read https://example.com/story for details"), "Read for details");
  assert.equal(stripPublicLinks("Visit www.example.com today"), "Visit today");
  assert.equal(stripPublicLinks("Source: example.com"), "Source:");
  assert.equal(stripPublicLinks("Source: EXAMPLE.COM"), "Source:");
});

test("keeps Markdown link labels while removing destinations", () => {
  assert.equal(stripPublicLinks("Read [the report](https://example.com/report) today"), "Read the report today");
});

test("sanitizes public title and text but preserves source metadata", () => {
  const item = sanitizePost({
    title: "Market update — https://example.com",
    text: "Bitcoin is moving. Read [analysis](https://example.com/report).",
    sources: ["https://example.com/report"]
  });
  assert.equal(item.title, "Market update —");
  assert.equal(item.text, "Bitcoin is moving. Read analysis.");
  assert.deepEqual(item.sources, ["https://example.com/report"]);
});

test("does not turn link-only copy into publishable text", () => {
  assert.equal(stripPublicLinks("https://example.com"), "");
});
