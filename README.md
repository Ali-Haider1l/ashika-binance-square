# Ashika Binance Square Publisher

A GitHub Actions-based Binance Square auto publisher with a no-paid-AI source-attributed news queue. It checks publisher pages before creating posts; it does not claim independent confirmation of the underlying events.

## Research pipeline (no paid AI key required)

The **Ashika Crypto Research Pipeline** runs four times daily (00:00, 06:00, 12:00 and 18:00 UTC; Bangladesh time 06:00, 12:00, 18:00 and 00:00). It can also be started manually from **Actions → Ashika Crypto Research Pipeline → Run workflow**.

It collects:
- Crypto headlines and summaries from CoinDesk, Cointelegraph and Bitcoin Magazine RSS feeds.
- Top-20 market snapshots from CoinGecko's public markets API.
- Source URLs, timestamps, provider status and duplicate-filtered story leads.

Research reports are saved under `research/daily/YYYY-MM-DD.md` and `.json`. The workflow also creates up to three editorial draft starters under `research/drafts/YYYY-MM-DD.md` and `.json`.

**Important:** no AI provider or paid AI key is required. The research workflow collects RSS and market leads and writes human-review draft starters; those starters remain unverified and are never copied into the publishing queue. Separately, immediately before each scheduled publish run, `scripts/auto-queue.mjs` checks fresh articles from CoinDesk, Cointelegraph, Decrypt, The Block and Bitcoin Magazine. Bitcoin Magazine is one source among several, not the only topic source. It fetches the original publisher page over HTTPS, checks the canonical URL and matches the page title to the RSS headline, then classifies each candidate into crypto topics such as Bitcoin, Ethereum, altcoins, DeFi, stablecoins, exchanges, regulation, security, institutional activity and Web3, then prefers topics and publishers used less often that day. It uses only the publisher's own page description to create a clearly attributed news brief. The automated check verifies the source attribution and metadata, not the underlying event independently; the public post explicitly says it is source-attributed, not independent confirmation. If the page cannot be checked or the metadata does not match, it skips that candidate rather than inventing a post.

## Publishing safety model

- Only queue content after checking every factual claim against reliable sources.
- Every queue item must include `verified: true`, a non-empty `sources` list, a short `factCheckNotes` field and original post text.
- The publisher does not independently fact-check or generate claims.
- Before publishing, the publisher automatically removes URLs, www links and bare domains from public post text and titles. Markdown links keep their readable label but lose the destination. Source URLs remain in the queue item `sources` metadata for audit and are never sent as public post copy. A post is not rejected just because it contains a link; it is skipped only if removing links leaves its required text/title empty or another safety check fails.
- The live hard cap is **6 posts per Bangladesh calendar day**, at 06:00, 09:00, 12:00, 15:00, 18:00 and 21:00 Asia/Dhaka. Each run publishes at most one item.
- The publisher is schedule-only (plus manual dispatch). Queue-file pushes do not start publishing, preventing overlapping push runs from publishing the same stale queue snapshot.
- Each scheduled run checks the queue. If empty, it attempts to create one source-attributed item from a fresh allowlisted publisher page; if no candidate passes verification, it skips that slot rather than inventing content.
- If fewer than six distinct approved source items are available during the day, fewer than six posts will publish. The system does not fabricate or repeat content to fill slots.
- Published items are moved to `queue/published/YYYY-MM-DD/` to prevent reposting.
- Never commit API keys, tokens, or other secrets.

## 1. Add the Binance Square API key

In Binance Square Creator Center, create the official Square OpenAPI key:
https://www.binance.com/square/creator-center/home

Then in this GitHub repository open **Settings → Secrets and variables → Actions → New repository secret**.

Name: `BINANCE_SQUARE_OPENAPI_KEY`

Paste the key directly into GitHub's secret field. Do not put it in a file or send it in chat.

## 2. Add a post to the queue

Create a JSON file under `queue/pending/`:

```json
{
  "type": "text",
  "verified": true,
  "sources": ["https://www.example.com/reliable-source"],
  "factCheckNotes": "All dates, figures and quoted claims checked against the linked source.",
  "text": "Your finished original Binance Square post goes here."
}
```

Supported types: `text`, `article`, `image` and `video`. See `queue/pending/README.md` for media fields.

## 3. Publisher schedule

Automatic runs are scheduled at 06:00, 09:00, 12:00, 15:00, 18:00 and 21:00 Bangladesh time. GitHub Actions cron uses UTC, so the configured schedule is `0 0,3,6,9,12,15 * * *`. GitHub may start scheduled jobs a little after the exact minute during busy periods. Each run publishes at most one verified item, and the hard daily cap is six. Manual dispatch is also subject to the same daily cap.

## Official publisher skill

https://github.com/binance/binance-skills-hub/tree/main/skills/binance/square-post

## Verify the Square OpenAPI key without publishing

Open **Actions → Verify Binance Square API Key → Run workflow**. This checks whether the configured secret authenticates against Square OpenAPI; it does not publish a post or guarantee posting permissions.
