import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const FEEDS = [
  { name: "CoinDesk", url: "https://www.coindesk.com/arc/outboundfeeds/rss/", domains: ["coindesk.com"] },
  { name: "Cointelegraph", url: "https://cointelegraph.com/rss", domains: ["cointelegraph.com"] },
  { name: "Decrypt", url: "https://decrypt.co/feed", domains: ["decrypt.co"] },
  { name: "The Block", url: "https://www.theblock.co/rss.xml", domains: ["theblock.co"] },
  { name: "Bitcoin Magazine", url: "https://bitcoinmagazine.com/.rss/full/", domains: ["bitcoinmagazine.com"] }
];

export const TOPIC_RULES = [
  ["bitcoin", /bitcoin|\\bbtc\\b|lightning network/i],
  ["ethereum", /ethereum|\\beth\\b|ether|layer[- ]?2|rollup/i],
  ["defi", /defi|decentralized finance|uniswap|aave|lending protocol|liquidity pool/i],
  ["stablecoins", /stablecoin|usdt|usdc|dai|digital dollar/i],
  ["altcoins", /altcoin|solana|\\bsol\\b|xrp|ripple|bnb|dogecoin|\\bdoge\\b|cardano|\\bada\\b|avalanche|\\bavax\\b|pepe|memecoin/i],
  ["exchanges", /binance|coinbase|kraken|bybit|exchange|trading platform/i],
  ["regulation", /regulat|sec |cftc|court|lawsuit|legislation|compliance|approval/i],
  ["security", /hack|exploit|security|scam|phishing|breach|stolen|vulnerab/i],
  ["institutional", /etf|institutional|blackrock|fidelity|grayscale|treasury|bank|asset manager/i],
  ["web3", /web3|nft|gaming|metaverse|tokenization|real.world asset|identity/i]
];

export function classifyTopic(value = "") {
  for (const [topic, pattern] of TOPIC_RULES) if (pattern.test(value)) return topic;
  return "crypto-markets";
}

function decode(value = "") {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function textOnly(value = "") {
  return decode(value.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ").trim();
}
function xmlTag(block, name) {
  const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? textOnly(match[1]) : "";
}
export function parseFeed(xml, source) {
  return [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].map(match => {
    const block = match[2];
    const href = block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i)?.[1] || "";
    return { source, title: xmlTag(block, "title"), url: xmlTag(block, "link") || href,
      summary: xmlTag(block, "description") || xmlTag(block, "summary") || xmlTag(block, "content") };
  }).filter(item => item.title && /^https:\/\//i.test(item.url));
}
function meta(html, wanted) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const key = tag.match(/\b(?:property|name)=["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const content = tag.match(/\bcontent=["']([^"']*)["']/i)?.[1];
    if (key === wanted.toLowerCase() && content) return textOnly(content);
  }
  return "";
}
function canonicalUrl(html, fallback) {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of tags) {
    if (!/\brel=["']canonical["']/i.test(tag)) continue;
    const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (href) { try { return new URL(href, fallback).href; } catch { return fallback; } }
  }
  return fallback;
}
function words(value) { return new Set(value.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(x => x.length > 2)); }
export function titlesMatch(feedTitle, pageTitle) {
  const a = words(feedTitle), b = words(pageTitle);
  if (!a.size || !b.size) return false;
  let overlap = 0;
  for (const word of a) if (b.has(word)) overlap++;
  return overlap / a.size >= 0.6;
}
export function extractArticleMetadata(html, fallbackUrl, fallbackTitle = "") {
  const title = meta(html, "og:title") || meta(html, "twitter:title") || textOnly(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
  const description = meta(html, "og:description") || meta(html, "description") || meta(html, "twitter:description");
  return { title: title || fallbackTitle, description, url: canonicalUrl(html, fallbackUrl),
    publishedAt: meta(html, "article:published_time") || meta(html, "datePublished") };
}
function allowedHost(url, domains) {
  try { const u = new URL(url); return u.protocol === "https:" && domains.some(d => u.hostname === d || u.hostname.endsWith("." + d)); }
  catch { return false; }
}
function jsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? jsonFiles(full) : (e.name.endsWith(".json") ? [full] : []);
  });
}
function usedUrls(root) {
  const result = new Set();
  for (const file of [...jsonFiles(path.join(root, "queue", "pending")), ...jsonFiles(path.join(root, "queue", "published"))]) {
    try { for (const url of JSON.parse(fs.readFileSync(file, "utf8")).sources || []) if (typeof url === "string") result.add(url.replace(/[?#].*$/, "").replace(/\/$/, "")); }
    catch { /* Ignore malformed historical records. */ }
  }
  return result;
}
function dhakaDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
function dailyCounts(root) {
  const topics = new Map();
  const publishers = new Map();
  const dir = path.join(root, "queue", "published", dhakaDate());
  for (const file of jsonFiles(dir)) {
    try {
      const item = JSON.parse(fs.readFileSync(file, "utf8"));
      const publisher = item.verification?.publisher || "unknown";
      const topic = item.verification?.topic || classifyTopic(item.text || "");
      publishers.set(publisher, (publishers.get(publisher) || 0) + 1);
      topics.set(topic, (topics.get(topic) || 0) + 1);
    } catch { /* Ignore malformed historical records. */ }
  }
  return { topics, publishers };
}
function slug(value) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 65) || "crypto-brief"; }

export async function createOneQueueItem({ root = process.cwd(), fetchImpl = fetch, now = new Date() } = {}) {
  const pending = path.join(root, "queue", "pending");
  fs.mkdirSync(pending, { recursive: true });
  const queued = fs.readdirSync(pending).filter(name => name.endsWith(".json"));
  if (queued.length) return { status: "queue_already_has_item", filename: queued.sort()[0] };
  const used = usedUrls(root);
  const counts = dailyCounts(root);
  const candidates = [];
  const orderedFeeds = [...FEEDS].sort((a,b) =>
    (counts.publishers.get(a.name) || 0) - (counts.publishers.get(b.name) || 0)
  );
  for (const feed of orderedFeeds) {
    let response;
    try { response = await fetchImpl(feed.url, { headers: { "user-agent": "AshikaSquareSourceVerifier/1.0" }, signal: AbortSignal.timeout(12000) }); }
    catch { continue; }
    if (!response.ok) continue;
    for (const candidate of parseFeed(await response.text(), feed.name).slice(0, 12)) {
      const key = candidate.url.replace(/[?#].*$/, "").replace(/\/$/, "");
      if (used.has(key) || !allowedHost(candidate.url, feed.domains)) continue;
      try {
        const page = await fetchImpl(candidate.url, { headers: { "user-agent": "Mozilla/5.0 (compatible; AshikaSquareSourceVerifier/1.0)" }, redirect: "follow", signal: AbortSignal.timeout(12000) });
        if (!page.ok || !allowedHost(page.url || candidate.url, feed.domains)) continue;
        const article = extractArticleMetadata(await page.text(), candidate.url, candidate.title);
        if (!allowedHost(article.url, feed.domains) || !article.description || article.description.length < 60 || !titlesMatch(candidate.title, article.title)) continue;
        const description = article.description.slice(0, 520).replace(/https?:\/\/\S+/gi, "").trim();
        if (description.length < 50) continue;
        const topic = classifyTopic(candidate.title + " " + description);
        candidates.push({ feed, candidate, article, description, topic });
      } catch { /* Try the next article. */ }
    }
  }
  candidates.sort((a,b) =>
    (counts.topics.get(a.topic) || 0) - (counts.topics.get(b.topic) || 0) ||
    (counts.publishers.get(a.feed.name) || 0) - (counts.publishers.get(b.feed.name) || 0)
  );
  const selected = candidates[0];
  if (selected) {
    const { feed, candidate, article, description, topic } = selected;
    const date = dhakaDate();
    const filename = date + "-" + slug(feed.name + "-" + new URL(article.url).pathname) + ".json";
    const item = {
      type: "text",
      verified: true,
      verification: {
        method: "publisher_page_metadata_match",
        status: "source_attribution_verified",
        publisher: feed.name,
        topic,
        canonicalUrl: article.url,
        metadataTitleMatched: true,
        descriptionFetchedFromPublisherPage: true,
        verifiedAt: now.toISOString(),
        scope: "Confirms the named publisher page exists and its page title matches the feed headline. It does not independently prove the underlying event or claim."
      },
      sources: [article.url],
      factCheckNotes: "Automated source-attribution check: fetched the HTTPS article page from the publisher's allowlisted domain and confirmed its canonical URL, matching page title and publisher-provided description. This verifies what the publisher page says, not the underlying event independently.",
      text: feed.name + " reports: " + article.title + "\n\n" + description + "\n\nThis is a source-attributed news brief, not independent confirmation of the reported event. I’ll be watching for primary-source details and further confirmation.\n\n#Crypto #CryptoNews #BinanceSquare"
    };
    fs.writeFileSync(path.join(pending, filename), JSON.stringify(item, null, 2) + "\n", { flag: "wx" });
    return { status: "queued", filename, publisher: feed.name, topic, source: article.url };
  }
  return { status: "no_verified_source_candidate" };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await createOneQueueItem()));
}
