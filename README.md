# Ashika Binance Square Publisher

A GitHub Actions-based, queue-driven publisher for Binance Square. It publishes **one pre-approved item per run** and never generates or fact-checks claims by itself.

## Important safety model

- Only queue content after checking every factual claim against reliable sources.
- Every queue item must include `verified: true`, a non-empty `sources` list, and a short `factCheckNotes` field.
- The publisher preserves your supplied text; it does not independently verify it.
- It processes one item per scheduled run and enforces a configurable daily cap (default: 3).
- Published items are moved to `queue/published/YYYY-MM-DD/` to prevent reposting.
- Never commit API keys, tokens, or other secrets.

## 1. Add the Binance Square API key

In Binance Square Creator Center, create the official Square OpenAPI key:
https://www.binance.com/square/creator-center/home

Then in this GitHub repository open **Settings → Secrets and variables → Actions → New repository secret**.

Name:
`BINANCE_SQUARE_OPENAPI_KEY`

Value: paste the key directly into GitHub's secret field. Do not put it in a file or send it in chat.

## 2. Add a post to the queue

Create a JSON file under `queue/pending/`, for example `queue/pending/2026-12-25-market-note.json`:

```json
{
  "type": "text",
  "verified": true,
  "sources": [
    "https://www.example.com/reliable-source"
  ],
  "factCheckNotes": "All dates, figures and quoted claims checked against the linked source.",
  "text": "Your finished Binance Square post goes here."
}
```

Supported types:

- `text`: `text`
- `article`: `title`, `text`
- `image`: `text`, `images` (array of repository-relative image paths; max 4)
- `video`: `text`, `video`, `duration` (seconds)

For article, image and video examples, see `queue/pending/README.md`.

## 3. Schedule and run

The workflow runs daily at 09:00, 15:00 and 21:00 Bangladesh time (Asia/Dhaka). It can also be started manually from **Actions → Binance Square Auto Publisher → Run workflow**.

The daily cap defaults to 3. You can change `MAX_POSTS_PER_DAY` in the workflow environment, but start conservatively. GitHub scheduled jobs can occasionally start late.

## 4. Media notes

Keep media files in the repository and reference them with paths relative to the repository root. Large videos may exceed GitHub's normal file limits; use Git LFS only after confirming your workflow can download the actual media object. The official publisher requires FFmpeg for video posts.

## Official publisher

This project uses the publishing scripts from Binance's official skills repository:
https://github.com/binance/binance-skills-hub/tree/main/skills/binance/square-post

The official Square skill publishes supplied content; it does not create a content calendar, fact-check posts, or guarantee scheduled delivery.

## 5. Verify the Square OpenAPI key without publishing

Open **Actions → Verify Binance Square API Key → Run workflow** and start the manual check. It uses Binance's official Square image-upload-ticket endpoint to confirm the key is accepted. It does **not** upload a file or create a post. Binance may issue a temporary upload ticket, which the test deliberately does not use or print.

This checks that the configured secret authenticates against Square OpenAPI; it does not test post publishing permissions or guarantee a future post will be accepted.
