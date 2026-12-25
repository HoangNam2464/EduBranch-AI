---
trigger: manual
---

# Product and architecture

EduBranch AI supports lecturer-authored case studies and student reflection. The [approved scope](../../docs/mvp-scope/PO-SCOPE-DECISIONS.md) and [feature contracts](../../specs/) define behavior. The domain notes beside this file cover individual features.

## Service boundaries

The browser calls the NestJS gateway. The gateway authenticates users, checks role and resource ownership and persists business state. Keep FastAPI under `/internal/v1` with `X-Internal-API-Key`, inaccessible from the public network. Its health probe is separate. See [service boundaries](../../docs/architecture/SERVICE-BOUNDARIES.md).

## Case lifecycle

AI creates a `DRAFT`. The lecturer reviews, approves and publishes it through `REVIEWED`, `APPROVED` and `PUBLISHED`. AI cannot edit approved content. Enforce publication in student SQL queries, including access through links and saved attempts. Course listings are enrollment-scoped.

## Learning modes

- Branching Study uses a reachable, acyclic tree within one case. Each non-terminal has two to four options. Terminal nodes have no outgoing options. Reveal consequences after completion in Journey Review, where students revisit pivotal decisions and write reasoning. Retry creates a separate attempt.
- Review Study uses context and a problem without a tree. Analysis is optional. A proposed solution and reasoning are required.
- Socratic support asks up to two rounds of questions in the lesson. Lecturers retain control of feedback and academic evaluation. AI cannot grade, rank or decide pass/fail. Research rubrics assess case quality only.
