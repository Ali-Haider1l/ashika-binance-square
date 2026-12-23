# Ashika Binance Square Publisher

A GitHub Actions-based Binance Square publisher with a separate no-AI crypto research collector.

## Research pipeline (no paid AI key required)

The **Ashika Crypto Research Pipeline** runs four times daily (00:00, 06:00, 12:00 and 18:00 UTC; Bangladesh time 06:00, 12:00, 18:00 and 00:00). It can also be started manually from **Actions → Ashika Crypto Research Pipeline → Run workflow**.

It collects:
- Crypto headlines and summaries from CoinDesk, Cointelegraph and Bitcoin Magazine RSS feeds.
- Top-20 market snapshots from CoinGecko's public markets API.
- Source URLs, timestamps, provider status and duplicate-filtered story leads.

Research reports are saved under `research/daily/YYYY-MM-DD.md` and `.json`. The workflow also creates up to three editorial draft starters under `research/drafts/YYYY-MM-DD.md` and `.json`.

**Important:** this is a research collector, not an AI writer or an independent fact-checker. RSS headlines, snippets and market snapshots are leads only. Open original sources and verify every material claim, date, number and context. The workflow can create up to three **draft starters** from the market snapshot and news leads. They are explicitly marked `verified: false`, `publishable: false`, and `needs_human_review`. They remain under `research/drafts/`; they are never copied into `queue/pending/`, never auto-approved and never published. Open original sources, verify claims, and add original analysis before manually creating a queue item.

## Publishing safety model

- Only queue content after checking every factual claim against reliable sources.
- Every queue item must include `verified: true`, a non-empty `sources` list, a short `factCheckNotes` field and original post text.
- The publisher does not independently fact-check or generate claims.
- Before publishing, the publisher automatically removes URLs, www links and bare domains from public post text and titles. Markdown links keep their readable label but lose the destination. Source URLs remain in the queue item `sources` metadata for audit and are never sent as public post copy. A post is not rejected just because it contains a link; it is skipped only if removing links leaves its required text/title empty or another safety check fails.
- The live hard cap is **6 posts per Bangladesh calendar day**, at 06:00, 09:00, 12:00, 15:00, 18:00 and 21:00 Asia/Dhaka. Each run publishes at most one queued item.
- Posts are queue-gated: only individually verified and approved items in `queue/pending/` can publish. Research draft starters are not publish-ready and are never auto-queued.
- If fewer than six approved queue items are available, fewer than six posts will publish. The system does not fabricate or repeat content to fill slots.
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

Automatic runs are scheduled at 06:00, 09:00, 12:00, 15:00, 18:00 and 21:00 Bangladesh time. Each run publishes at most one verified, approved queue item. The hard daily cap is six. Manual dispatch and queue-file pushes are also subject to the same six-post daily cap.

## Official publisher skill

https://github.com/binance/binance-skills-hub/tree/main/skills/binance/square-post

## Verify the Square OpenAPI key without publishing

Open **Actions → Verify Binance Square API Key → Run workflow**. This checks whether the configured secret authenticates against Square OpenAPI; it does not publish a post or guarantee posting permissions.
