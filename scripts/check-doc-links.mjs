#!/usr/bin/env node
/**
 * EduBranch-AI — Living Documentation Relative Link Verifier (Spec 027 / T004: DOC-01, 03..06)
 *
 * Scans README.md and living Markdown documents under docs/** while respecting
 * AGENTS.md Rules 1–2 (Immutable Baselines & Historical Snapshots are excluded
 * from rewrite/link failure enforcement).
 *
 * Exit code:
 *   0 — all relative file links in living docs resolve cleanly
 *   1 — one or more broken relative links detected
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "..");

const EXCLUDED_RELATIVE_PREFIXES = [
  "docs/01_MASTER-TASKS.md",
  "docs/02_SPRINT-TASKS.md",
  "docs/03_TASK-DETAILS.md",
  "docs/06_QA.md",
  "docs/5.Sprint_Backlog/",
  "docs/audits/",
  "docs/team/",
];

const LIVING_QA_REPORTS = new Set([
  "docs/qa/TESTING-STRATEGY.md",
  "docs/qa/QA-016-LOAD-TEST-REPORT.md",
  "docs/qa/WCAG-21-AA-AUDIT-REPORT.md",
  "docs/qa/CLEAN-ROOM-AND-BACKUP-RESTORE-REPORT.md",
  "docs/qa/LIVE-QA-CLOSURE-REPORT.md",
  "docs/qa/HUMAN-UAT-READINESS-PACK.md",
]);

// Offline PO baseline document noted in AGENTS.md ("kept offline by PO")
const OFFLINE_PO_ARTIFACTS = new Set([
  "docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx",
]);

function toPosix(relPath) {
  return relPath.replace(/\\/g, "/");
}

function isHistoricalOrImmutable(relFile, content) {
  if (EXCLUDED_RELATIVE_PREFIXES.some((prefix) => relFile === prefix || relFile.startsWith(prefix))) {
    return true;
  }
  if (relFile.startsWith("docs/qa/") && !LIVING_QA_REPORTS.has(relFile)) {
    return true;
  }
  // Check top 25 lines for explicit HISTORICAL SNAPSHOT / SUPERSEDED / IMMUTABLE BASELINE banner
  const head = content.split(/\r?\n/).slice(0, 25).join("\n");
  if (/\b(HISTORICAL SNAPSHOT|IMMUTABLE BASELINE)\b/i.test(head) && !LIVING_QA_REPORTS.has(relFile) && relFile !== "docs/README.md") {
    return true;
  }
  return false;
}

function collectMarkdownFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectMarkdownFiles(full, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      out.push(full);
    }
  }
  return out;
}

function stripFencedCodeBlocks(markdown) {
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let fenceMarker = "";
  return lines.map((line) => {
    const m = line.match(/^\s*(`{3,}|~{3,})/);
    if (m) {
      const markerChar = m[1][0];
      if (!inFence) {
        inFence = true;
        fenceMarker = markerChar;
        return "";
      }
      if (markerChar === fenceMarker) {
        inFence = false;
        fenceMarker = "";
        return "";
      }
    }
    return inFence ? "" : line;
  });
}

function stripInlineCode(line) {
  return line.replace(/`[^`]*`/g, "");
}

const candidateFiles = [
  path.join(repoRoot, "README.md"),
  ...collectMarkdownFiles(path.join(repoRoot, "docs")),
].filter((f) => fs.existsSync(f));

let scannedFiles = 0;
let skippedHistorical = 0;
let checkedLinks = 0;
const broken = [];

const linkRegex = /!?\[[^\]]*\]\(([^)]+)\)/g;

for (const absFile of candidateFiles) {
  const relFile = toPosix(path.relative(repoRoot, absFile));
  const content = fs.readFileSync(absFile, "utf8");
  if (isHistoricalOrImmutable(relFile, content)) {
    skippedHistorical += 1;
    continue;
  }
  scannedFiles += 1;
  const lines = stripFencedCodeBlocks(content);
  for (let i = 0; i < lines.length; i += 1) {
    const line = stripInlineCode(lines[i]);
    linkRegex.lastIndex = 0;
    let match;
    while ((match = linkRegex.exec(line)) !== null) {
      let rawTarget = match[1].trim();
      if (!rawTarget) continue;
      // Strip optional title in markdown link: (path "title")
      if (rawTarget.includes(" ")) {
        const spaceIdx = rawTarget.indexOf(" ");
        const maybeTitle = rawTarget.slice(spaceIdx).trim();
        if (maybeTitle.startsWith('"') || maybeTitle.startsWith("'")) {
          rawTarget = rawTarget.slice(0, spaceIdx).trim();
        }
      }
      if (rawTarget.startsWith("<") && rawTarget.endsWith(">")) {
        rawTarget = rawTarget.slice(1, -1).trim();
      }
      if (
        rawTarget.startsWith("#") ||
        /^(https?:|mailto:|tel:|data:|javascript:|mdc:|file:)/i.test(rawTarget)
      ) {
        continue;
      }

      const [pathPart] = rawTarget.split("#");
      const cleanRelTarget = decodeURIComponent(pathPart.split("?")[0]).trim();
      if (!cleanRelTarget) continue;

      checkedLinks += 1;
      const resolved = path.resolve(path.dirname(absFile), cleanRelTarget);
      const repoRelResolved = toPosix(path.relative(repoRoot, resolved));

      if (OFFLINE_PO_ARTIFACTS.has(repoRelResolved)) {
        continue;
      }
      if (!fs.existsSync(resolved)) {
        broken.push({
          file: relFile,
          line: i + 1,
          target: rawTarget,
          resolved: repoRelResolved,
        });
      }
    }
  }
}

if (broken.length > 0) {
  for (const b of broken) {
    console.error(`BROKEN_LINK ${b.file}:${b.line} -> ${b.target} (resolved: ${b.resolved})`);
  }
}
console.log(
  `doc-links: ${scannedFiles} living docs scanned (${skippedHistorical} historical/immutable skipped), ${checkedLinks} relative links checked, ${broken.length} broken`,
);
process.exit(broken.length > 0 ? 1 : 0);
