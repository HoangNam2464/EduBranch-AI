# Implementation Plan & Allowlist: `BLOCK 05–06 / Spec 027` (`Live QA Closure, Docs/Jira Sync, Repo Consolidation & Release Readiness`)

**Branch**: `chore/qa-governance-release-consolidation` | **Migrations**: `None` | **Spec**: [spec.md](spec.md)

## Source Code & Documentation Allowlist (Proposed for `G7` Approval)
```text
docker-compose.yml                                                       [MODIFY — public MinIO image cgr.dev/chainguard/minio:latest + user: "0:0" for clean-room install]
ai-service/tests/test_generation/test_live_flow2.py                      [MODIFY — F-QG2-09 real query-compatible embedding in QA_LIVE test]
backend/test/load/**                                                     [NEW — selective port of 7 QA-016 files from 13a99f9]
scripts/**                                                               [MODIFY — DOC-01 screenshot script & link checker]
README.md                                                                [MODIFY — final architecture, migrations V1..V15 & setup sync]
docs/**                                                                  [MODIFY — DOC-03..06, JIRA-KEY-MAP.md, final Capstone Defense package]
```
