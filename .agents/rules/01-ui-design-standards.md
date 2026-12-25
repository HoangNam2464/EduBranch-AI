---
trigger: manual
---

# Frontend maintenance

Use the [approved screen register](../../docs/mvp-scope/MVP-FIGMA-REGISTER.md) and [screen notes](../../docs/design/UX-SCREEN-NOTES.md) for the affected flow. Distinguish visual approval from behavior. Preserve the light theme, local fonts, shared layouts, components and tokens in `frontend/src/index.css`. Keep navigation in `src/routes/paths.ts`.

Use Vietnamese by default and English through the language switch. Keep each screen in a single language. Use the existing i18n keys and approval registry. Verify release copy with `node scripts/l10n-approval-check.mjs --release` from the repository root.

Render real data and distinguish zero, missing, loading, permission denied, failed and empty states. Preserve input on recoverable errors. Keep controls labelled, keyboard accessible and visibly focused, with WCAG 2.2 AA contrast. Avoid layout jumps, clipped actions and horizontal overflow.

Check the changed journey in a real browser with the relevant role, both languages and responsive widths including 390 and 1440 px. Include wider desktop and tablet checks when shared layouts change. Check keyboard navigation and errors in the console.
