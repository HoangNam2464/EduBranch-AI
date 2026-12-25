# English Localization Copy Review: Courses & Materials [FE-026]

> **Governance Notice**:
> - **Total Keys Registered**: 0 active keys in this legacy spec table (all shipped Courses & Materials keys live in `docs/l10n/shared-copy-review.md` under `g2.*`, `courses.*`, and `materials.*`; the 30 superseded `FE-026` draft `STALE` rows were pruned in `Spec 026` / `T004` on `2026-12-07`).
> - **Registry Schema**: Schema A (`| key | vi | en | status | approved_by | approved_on | source |`). A row with status `APPROVED` strictly requires a non-empty, non-placeholder `approved_by` and a valid calendar date `approved_on` in `YYYY-MM-DD` format (rejected otherwise with `APPROVAL_INCOMPLETE`).
> - **Array Key Notation**: For array values (e.g. i18next `returnObjects`), keys descend into arrays using numeric index segments (e.g. `g1.landing.how.steps.0`, `g1.landing.how.steps.0.title`); leaf nodes must be strings (numbers, booleans and null are flagged as errors).
> - **Status Authority**: ONLY the Product Owner (PO) changes status from `PROPOSED` to `APPROVED` and fills `approved_by` and `approved_on`. Implementers and agents draft copy only and MUST NEVER set status to APPROVED themselves.
> - **Release Rule**: Quality Gate QG4 runs `node scripts/l10n-approval-check.mjs --release` (exit 0 required) and fails while any English string in the release scope is `PROPOSED`, unregistered, or modified without re-approval, or if no English locale files are found (`NO_EN_LOCALES`). Regression test suite: `node --test scripts/l10n-approval-check.test.mjs`.

---

## Copy Review Table

| key | vi | en | status | approved_by | approved_on | source |
|---|---|---|:---:|:---:|:---:|---|

> **Archival Note (`2026-12-07`, `Spec 026` / `T004`)**: All active `Courses` and `Materials` localization keys (`g2.courses.*`, `g2.materials.*`, `g2.sources.*`, `g2.archiveCourse.*`, `g2.restoreCourse.*`, `g2.uploadMaterials.*`, `g2.deleteMaterial.*`, `ragInspector.*`) are registered and PO-approved in `docs/l10n/shared-copy-review.md`.
