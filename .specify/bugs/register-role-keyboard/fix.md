# Bug Fix — Register role keyboard navigation

- Slug `register-role-keyboard`
- Date 2026-12-12
- Assessment [assessment.md](assessment.md)
- Status applied to local QA frontend

`RoleSelector.tsx` now renders styled native radios sharing a generated group name. Chrome implements the tab and arrow behavior. The shared selector keeps its controlled value, visible keyboard focus and existing labels for register and OAuth onboarding.

Chrome passed the before/after scenario at 390, 1024 and 1440 px on Docker main. Frontend unit suite passed 466 tests, and the TypeScript/Vite Docker build succeeded. The visual reviewer independently verified at 390 and 1440 px and matched the runtime image label to the exact patch hash.

The QA base is `b6d2ade7ff5af28498c69067a0a801477463506a`. The uncommitted single-file patch SHA-256 is `dd3cd572f9bb54b4b4ab32b3ad2a5089cbe3ad5acf5c927d0d3193aed7a9ccaf`.
