# Changes and releases

For a routine fix, reproduce the problem, trace the affected code and add a regression check where practical. Keep unrelated changes separate. Documentation changes usually need link and consistency checks.

For behavior, access or schema changes, verify the relevant approved requirement and contract. Cover invalid inputs, ownership, persistence and recovery where applicable. Update contracts and operational notes alongside the change. Use Spec Kit when a written plan or cross-service traceability would help. Existing specs and decisions remain available.

## Verification

Run checks for the affected services. Use isolated test databases and storage.

| Area | Checks |
|---|---|
| Backend | `npm run lint`, `npm run build`, `npm test -- --runInBand` and applicable `npm run test:e2e -- --runInBand` suites |
| Frontend | `npm run lint`, `npm test`, `npm run build` and browser checks for changed screens |
| AI service | `pytest -rs` with required services. Identify tests using a real provider separately |
| Documentation | `node scripts/check-doc-links.mjs` |
| Localization | `node scripts/l10n-approval-check.mjs --release` |

## Review and release

Open a PR to `develop`. Describe the change, verification, unresolved risks and rollback impact. Check the current head against [CI](../../.github/workflows/) and obtain the required Code Owner review. Preserve branch protection. Verify the merged revision before release.

Production is a separate manual operation. Confirm UAT, release approval for the exact SHA, backups, migration compatibility and rollback readiness using the [deployment guide](../../deploy/README.md). Check service health and the affected journeys after rollout.
