import test from "node:test";
import assert from "node:assert/strict";
import { parseFeed, extractArticleMetadata, titlesMatch } from "../scripts/auto-queue.mjs";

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
