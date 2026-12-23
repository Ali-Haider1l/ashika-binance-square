import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const feeds = [
  { name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/" },
  { name: "Cointelegraph", url: "https://cointelegraph.com/rss" },
  { name: "Bitcoin Magazine", url: "https://bitcoinmagazine.com/.rss/full/" }
];
const outDir = path.join(root, "research", "daily");
const date = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());
const capturedAt = new Date().toISOString();

function decodeXml(value = "") {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
}
function tag(block, name) {
  const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? decodeXml(match[1]).replace(/<[^>]+>/g, " ").replace(/\\s+/g, " ").trim() : "";
}
function parseFeed(xml, source) {
  const blocks = [...xml.matchAll(/<(item|entry)(?:\\s[^>]*)?>([\\s\\S]*?)<\\/\\1>/gi)];
  return blocks.map((match) => {
    const block = match[2];
    const linkTag = block.match(/<link\\b[^>]*href=["']([^"']+)["'][^>]*\\/?\s*>/i);
    const link = tag(block, "link") || (linkTag ? linkTag[1] : "");
    const title = tag(block, "title");
    const description = tag(block, "description") || tag(block, "summary") || tag(block, "content");
    const publishedAt = tag(block, "pubDate") || tag(block, "published") || tag(block, "updated");
    return { source, title, url: link.trim(), publishedAt, summary: description.slice(0, 700) };
  }).filter(x => x.title && /^https?:\\/\\//i.test(x.url));
}
async function fetchFeed(feed) {
  try {
    const response = await fetch(feed.url, {
      headers: { "user-agent": "AshikaBinanceSquareResearch/1.0 (+https://github.com/Ali-Haider1l/ashika-binance-square)" },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const xml = await response.text();
    return { source: feed.name, url: feed.url, ok: true, items: parseFeed(xml, feed.name).slice(0, 15) };
  } catch (error) {
    return { source: feed.name, url: feed.url, ok: false, error: String(error.message || error), items: [] };
  }
}
async function fetchMarkets() {
  const url = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&sparkline=false&price_change_percentage=24h";
  try {
    const response = await fetch(url, {
      headers: { "user-agent": "AshikaBinanceSquareResearch/1.0" },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const rows = await response.json();
    return {
      provider: "CoinGecko public API",
      url,
      ok: true,
      items: rows.map(x => ({
        id: x.id, symbol: x.symbol, name: x.name, rank: x.market_cap_rank,
        priceUsd: x.current_price, marketCapUsd: x.market_cap,
        volume24hUsd: x.total_volume, change24hPct: x.price_change_percentage_24h,
        observedAt: x.last_updated
      }))
    };
  } catch (error) {
    return { provider: "CoinGecko public API", url, ok: false, error: String(error.message || error), items: [] };
  }
}

const feedResults = await Promise.all(feeds.map(fetchFeed));
const marketResult = await fetchMarkets();
const seen = new Set();
const articles = feedResults.flatMap(x => x.items).filter(item => {
  const key = item.url.replace(/[?#].*$/, "").replace(/\/$/, "");
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
const report = {
  schemaVersion: 1,
  dateDhaka: date,
  capturedAt,
  mode: "research-only-no-ai-no-publishing",
  disclaimer: "Collected headlines and market snapshots are leads for human review, not verified facts or publish-ready copy. Open every source and independently verify material claims before drafting or publishing.",
  feeds: feedResults.map(({ source, url, ok, error, items }) => ({ source, url, ok, error: error || null, itemCount: items.length })),
  marketSnapshot: marketResult,
  articles
};
fs.mkdirSync(outDir, { recursive: true });
const jsonPath = path.join(outDir, date + ".json");
const mdPath = path.join(outDir, date + ".md");
fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + "\n");
const lines = [
  "# Crypto research leads — " + date + " (Asia/Dhaka)",
  "",
  "> Research leads only. This is not fact-checking, AI-generated analysis, or publish-ready content. Verify claims at the original source before use.",
  "",
  "Captured: " + capturedAt,
  "",
  "## Feed status",
  ...feedResults.map(x => "- " + x.source + ": " + (x.ok ? x.items.length + " items" : "FAILED — " + x.error)),
  "",
  "## Market snapshot (CoinGecko public API)",
  marketResult.ok ? "| Asset | Price USD | 24h change | Market cap USD |" : "Unavailable: " + marketResult.error,
  ...(marketResult.ok ? ["|---|---:|---:|---:|", ...marketResult.items.slice(0, 20).map(x => "| " + x.name + " (" + x.symbol.toUpperCase() + ") | " + x.priceUsd + " | " + x.change24hPct + "% | " + x.marketCapUsd + " |")] : []),
  "",
  "## News leads",
  ...articles.map((x, i) => (i + 1) + ". **" + x.title + "** — " + x.source + (x.publishedAt ? " (" + x.publishedAt + ")" : "") + "\n   " + x.url + (x.summary ? "\n   " + x.summary : "")),
  "",
  "## Publishing gate",
  "- No post was generated or published by this workflow.",
  "- A human must open the source, verify every material claim and date, check context, and approve original wording.",
  "- Never set `verified: true` just because an item appears in this report."
];
fs.writeFileSync(mdPath, lines.join("\n") + "\n");
console.log("Research report written: " + path.relative(root, mdPath));
console.log("Unique news leads: " + articles.length);
console.log("Market snapshot: " + (marketResult.ok ? "success" : "unavailable"));
if (!feedResults.some(x => x.ok) && !marketResult.ok) {
  console.error("All research providers failed; report contains provider errors.");
  process.exitCode = 1;
}
