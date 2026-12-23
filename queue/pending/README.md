# Pending post queue

Add one JSON file per post in this folder. Files are processed in alphabetical order, one post per workflow run.

Every item must contain:
- `verified: true`
- `sources`: at least one source URL
- `factCheckNotes`: brief note describing what was checked
- `type`: `text`, `article`, `image`, or `video`

Examples:

## Article
```json
{
  "type": "article",
  "verified": true,
  "sources": ["https://www.example.com/source"],
  "factCheckNotes": "Claims and dates cross-checked.",
  "title": "Article title",
  "text": "Full article body."
}
```

## Image post
```json
{
  "type": "image",
  "verified": true,
  "sources": ["https://www.example.com/source"],
  "factCheckNotes": "Chart data checked against source.",
  "text": "Caption for the image.",
  "images": ["media/chart.png"]
}
```

## Video post
```json
{
  "type": "video",
  "verified": true,
  "sources": ["https://www.example.com/source"],
  "factCheckNotes": "All spoken and on-screen claims checked.",
  "text": "Video caption.",
  "video": "media/clip.mp4",
  "duration": 32
}
```

Do not place secrets or API keys in queue files. The `verified` flag is an operator attestation, not an automated fact-check.
