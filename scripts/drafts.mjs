import fs from "node:fs";
import path from "node:path";
import { buildDrafts } from "./draft-lib.mjs";

const root = process.cwd();
const dailyDir = path.join(root, "research", "daily");
const draftDir = path.join(root, "research", "drafts");
const reports = fs.readdirSync(dailyDir).filter(name => /^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort();
if (!reports.length) throw new Error("No daily research JSON report found.");
const reportPath = path.join(dailyDir, reports.at(-1));
const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
const drafts = buildDrafts(report);
fs.mkdirSync(draftDir, { recursive: true });
const date = report.dateDhaka || reports.at(-1).slice(0, 10);
const jsonPath = path.join(draftDir, date + ".json");
const mdPath = path.join(draftDir, date + ".md");
const payload = {
  schemaVersion: 1,
  dateDhaka: date,
  mode: "draft-only-human-review-required",
  disclaimer: "These are editorial starters, not verified facts or approved posts. Never publish without opening the original sources, checking all claims and adding original analysis.",
  drafts
};
fs.writeFileSync(jsonPath, JSON.stringify(payload, null, 2) + "\n");
const lines = [
  "# Editorial draft starters — " + date, "",
  "> NOT VERIFIED. NOT PUBLISHABLE. These drafts are for human editing only. Nothing is added to queue/pending and nothing is published.", "",
  ...drafts.flatMap((draft, index) => [
    "## " + (index + 1) + ". " + draft.type, "",
    "- Status: " + draft.status,
    "- Verified: " + draft.verified,
    "- Publishable: " + draft.publishable,
    "- Source: " + draft.sources[0],
    "- Review note: " + draft.sourceNotes, "",
    draft.text, ""
  ]),
  "## Required before publication",
  "- Open the original source and verify all material claims, dates and numbers.",
  "- Check primary sources and independent corroboration where relevant.",
  "- Add original analysis; do not merely repackage a headline.",
  "- Obtain explicit human approval and create a separate verified queue item."
];
fs.writeFileSync(mdPath, lines.join("\n") + "\n");
console.log("Created " + drafts.length + " human-review draft starters.");
