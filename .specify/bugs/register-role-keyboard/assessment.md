# Bug Assessment — Register role keyboard navigation

- Slug `register-role-keyboard`
- Date 2026-12-12
- Source independent Chrome and Figma review on integration SHA `b6d2ade7ff5af28498c69067a0a801477463506a`
- Verdict valid, P2 accessibility

On `/register` at 390 × 844, focus Sinh viên and press ArrowRight. Nothing changes. Tab reaches the other radio and Space selects it. The radio group should use one tab stop and permit arrow-key role changes.

The shared `RoleSelector` uses two buttons with role radio. It has neither roving focus nor an arrow-key handler. The same component backs OAuth onboarding.

Replace the button emulation with one native radio group. Keep the rendered card states, labels, controlled role, and form field logic. Verify the tab sequence, arrows in both directions, focus indication, existing click behavior, and preservation of name, email and password across role changes. This changes the shared selector only.
