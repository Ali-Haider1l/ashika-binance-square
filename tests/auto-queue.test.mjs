import test from "node:test";
import assert from "node:assert/strict";
import { parseFeed, extractArticleMetadata, titlesMatch, classifyTopic, FEEDS } from "../scripts/auto-queue.mjs";

test("parses RSS and Atom article links", () => {
  const rss = '<rss><channel><item><title>Bitcoin market update</title><link>https://www.coindesk.com/markets/bitcoin-update/</link><description>Details from the publisher.</description></item></channel></rss>';
  const atom = '<feed><entry><title>Ethereum report</title><link href="https://cointelegraph.com/news/ethereum-report" rel="alternate"/></entry></feed>';
  assert.equal(parseFeed(rss, "CoinDesk")[0].url, "https://www.coindesk.com/markets/bitcoin-update/");
  assert.equal(parseFeed(atom, "Cointelegraph")[0].url, "https://cointelegraph.com/news/ethereum-report");
});

test("extracts publisher page metadata and canonical URL", () => {
  const html = '<html><head><meta property="og:title" content="Bitcoin market update | CoinDesk"><meta property="og:description" content="A sufficiently detailed publisher description that explains the news in context and can be attributed."><link rel="canonical" href="https://www.coindesk.com/markets/bitcoin-update/"></head></html>';
  const result = extractArticleMetadata(html, "https://www.coindesk.com/old");
  assert.equal(result.url, "https://www.coindesk.com/markets/bitcoin-update/");
  assert.match(result.title, /Bitcoin market update/);
  assert.match(result.description, /sufficiently detailed/);
});

test("requires meaningful title overlap", () => {
  assert.equal(titlesMatch("Bitcoin market update", "Bitcoin market update | CoinDesk"), true);
  assert.equal(titlesMatch("Bitcoin market update", "Ethereum ETF launches today"), false);
});

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createOneQueueItem } from "../scripts/auto-queue.mjs";

test("creates one source-attributed queue item only after publisher page metadata matches", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "ashika-square-"));
  const feedXml = '<rss><channel><item><title>Bitcoin market update</title><link>https://www.coindesk.com/news/bitcoin-market-update/</link><description>Feed summary.</description></item></channel></rss>';
  const pageHtml = '<html><head><meta property="og:title" content="Bitcoin market update | CoinDesk"><meta property="og:description" content="A detailed report description from the publisher page that is long enough to support an attributed news brief and includes meaningful context for readers."><link rel="canonical" href="https://www.coindesk.com/news/bitcoin-market-update/"></head></html>';
  let calls = 0;
  const fetchImpl = async url => {
    calls++;
    if (String(url).includes("/rss/")) return { ok: true, text: async () => feedXml };
    return { ok: true, url: "https://www.coindesk.com/news/bitcoin-market-update/", text: async () => pageHtml };
  };
  try {
    const result = await createOneQueueItem({ root, fetchImpl, now: new Date("2026-12-24T00:00:00Z") });
    assert.equal(result.status, "queued");
    // Five configured feeds are checked; only the matching candidate page is fetched.
    assert.equal(calls, FEEDS.length + 1);
    const file = path.join(root, "queue", "pending", result.filename);
    const item = JSON.parse(fs.readFileSync(file, "utf8"));
    assert.equal(item.verified, true);
    assert.equal(item.verification.status, "source_attribution_verified");
    assert.match(item.text, /^CoinDesk reports:/);
    assert.equal(item.sources[0], "https://www.coindesk.com/news/bitcoin-market-update/");
    assert.equal(fs.readdirSync(path.join(root, "queue", "pending")).length, 1);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("covers broad crypto topics rather than Bitcoin only", () => {
  assert.equal(classifyTopic("Ethereum layer 2 rollup upgrade"), "ethereum");
  assert.equal(classifyTopic("Solana and XRP altcoin market"), "altcoins");
  assert.equal(classifyTopic("DeFi lending protocol exploit"), "defi");
  assert.equal(classifyTopic("USDC stablecoin legislation"), "stablecoins");
  assert.equal(classifyTopic("SEC regulation of crypto ETFs"), "regulation");
  assert.equal(classifyTopic("NFT gaming and Web3 identity"), "web3");
});

test("uses broad multi-publisher coverage with Bitcoin Magazine as one source", () => {
  assert.ok(FEEDS.some(feed => feed.name === "CoinDesk"));
  assert.ok(FEEDS.some(feed => feed.name === "Cointelegraph"));
  assert.ok(FEEDS.some(feed => feed.name === "Decrypt"));
  assert.ok(FEEDS.some(feed => feed.name === "The Block"));
  assert.equal(FEEDS.filter(feed => feed.name === "Bitcoin Magazine").length, 1);
});
