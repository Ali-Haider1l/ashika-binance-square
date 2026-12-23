import test from "node:test";
import assert from "node:assert/strict";
import { buildDrafts } from "../scripts/draft-lib.mjs";

test("creates at most three draft starters and never marks them publishable", () => {
  const report = {
    capturedAt: "2026-12-24T00:00:00.000Z",
    marketSnapshot: {
      ok: true, url: "https://api.coingecko.com/api/v3/coins/markets",
      items: [{ id: "bitcoin", symbol: "btc", priceUsd: 90000, change24hPct: 2.5, observedAt: "2026-12-24T00:00:00Z" }]
    },
    articles: Array.from({ length: 5 }, (_, i) => ({
      title: "Story " + i, url: "https://example.com/story-" + i, source: "Example"
    }))
  };
  const drafts = buildDrafts(report);
  assert.equal(drafts.length, 3);
  assert.ok(drafts.every(d => d.verified === false && d.publishable === false));
  assert.ok(drafts.every(d => d.status === "needs_human_review"));
});

test("does not create a market draft from missing or invalid market data", () => {
  const drafts = buildDrafts({
    marketSnapshot: { ok: true, url: "https://example.com", items: [{ symbol: "btc", priceUsd: null, change24hPct: 1 }] },
    articles: []
  });
  assert.equal(drafts.length, 0);
});

test("ignores news entries without a valid source URL", () => {
  const drafts = buildDrafts({ articles: [{ title: "Unlinked headline", url: "javascript:alert(1)" }] });
  assert.equal(drafts.length, 0);
});
