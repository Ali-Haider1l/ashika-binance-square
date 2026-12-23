export function buildDrafts(report) {
  const capturedAt = report?.capturedAt || new Date(0).toISOString();
  const drafts = [];
  const market = report?.marketSnapshot;

  if (market?.ok && Array.isArray(market.items)) {
    for (const asset of market.items.slice(0, 1)) {
      const symbol = String(asset.symbol || "").toUpperCase();
      if (!symbol || !Number.isFinite(asset.priceUsd) || !Number.isFinite(asset.change24hPct)) continue;
      const observedAt = asset.observedAt || capturedAt;
      const change = asset.change24hPct;
      const direction = change > 0 ? "up" : change < 0 ? "down" : "almost unchanged";
      drafts.push({
        id: "market-" + String(asset.id || symbol).replace(/[^a-z0-9-]/gi, "-"),
        type: "market_snapshot",
        status: "needs_human_review",
        verified: false,
        publishable: false,
        sources: [market.url],
        sourceNotes: "CoinGecko public API snapshot only. Recheck the live price, percentage change, timestamp and methodology before publication.",
        capturedAt,
        text: "Market check: " + symbol + " was recorded at $" + asset.priceUsd + " with a 24-hour change of " + change + "% (" + direction + ") in the CoinGecko snapshot.\n\nThis is a time-specific data point, not a prediction or trading signal. Before posting, confirm the figures against a fresh source and add your own explanation of what may be driving the move.\n\nSnapshot timestamp: " + observedAt + "\n\n#Crypto #MarketUpdate"
      });
    }
  }

  const articles = Array.isArray(report?.articles) ? report.articles : [];
  for (const article of articles) {
    if (drafts.length >= 3) break;
    if (!article?.title || !/^https?:\/\//i.test(article.url || "")) continue;
    drafts.push({
      id: "news-" + drafts.length + "-" + Buffer.from(article.url).toString("base64url").slice(0, 12),
      type: "news_editorial_starter",
      status: "needs_human_review",
      verified: false,
      publishable: false,
      sources: [article.url],
      sourceNotes: "RSS headline and snippet are discovery leads only. Open the original article and independently verify every material claim, date, figure and context.",
      capturedAt,
      text: "A crypto story to examine: " + article.title + "\n\nBefore drawing a conclusion, check the original report, identify the primary source behind its key claim, and compare it with independent reporting.\n\nMy analysis: [Add your own original, evidence-based takeaway after verification.]\n\nWhat I’m watching next: [Add a specific, verifiable follow-up.]\n\nSource: " + article.url
    });
  }
  return drafts;
}
