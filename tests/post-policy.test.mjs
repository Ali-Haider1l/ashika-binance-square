import test from "node:test";
import assert from "node:assert/strict";
import { containsPublicLink, assertNoPublicLinks } from "../scripts/post-policy.mjs";

test("detects direct URLs and www links in public post copy", () => {
  assert.equal(containsPublicLink("Read https://example.com/story"), true);
  assert.equal(containsPublicLink("Visit www.example.com"), true);
  assert.equal(containsPublicLink("Source: example.com"), true);
  assert.equal(containsPublicLink("Source: EXAMPLE.COM"), true);
});

test("detects markdown links in public post copy", () => {
  assert.equal(containsPublicLink("Read [the report](https://example.com/report)"), true);
});

test("allows source URLs in queue metadata while public copy remains link-free", () => {
  assert.doesNotThrow(() => assertNoPublicLinks({ text: "Bitcoin markets are volatile. What signals are you watching?", sources: ["https://example.com/research"] }));
});

test("rejects links in post text and title before publisher invocation", () => {
  assert.throws(() => assertNoPublicLinks({ title: "Market update", text: "Full source: https://example.com" }, "sample.json"), /contains a link/);
  assert.throws(() => assertNoPublicLinks({ title: "More at www.example.com", text: "Original analysis" }), /contains a link/);
});
