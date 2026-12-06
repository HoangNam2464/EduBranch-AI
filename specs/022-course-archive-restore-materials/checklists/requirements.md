# Specification Quality Checklist: `SLICE-04 / Spec 022` (Course Code, Archive/Restore & Material Re-upload)

**Created**: `2026-12-06` | **Feature**: [spec.md](../spec.md)

- [x] Zero `[NEEDS CLARIFICATION]` markers remain (`B1, B2, B3, B5, B6, UI-MAT-01` encoded)
- [x] Zero database migrations required (uses existing `courses.course_code` and `courses.is_active`)
- [x] Functional requirements (`FR-001`..`FR-004`) and measurable outcomes (`SC-001`..`SC-003`) are complete and testable
- [x] Covers RBAC (`403`), archived-course mutation lock (`409`), validation (`400`), `VI/EN`, and `1024–1920px` viewports (`16/16 PASS`)
