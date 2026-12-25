# EduBranch AI — Decision Tree Domain Model

> **Terminal A — PO 2026-11-30, spec016 G1–G6/G7 approved.** Valid Branching Study graphs contain a root and at least one child, reachable explicit outcome nodes (`is_terminal = TRUE`, zero outgoing options), and 2–4 choices per decision. Every choice targets a node in the same case; NULL/omitted targets do not complete an attempt. SQL nullable columns remain unchanged for compatibility; no automatic legacy-data repair is authorized. This correction does not approve unrelated scope or claim merged/verified release status.

> - **Document Class**: `[LIVING ARCHITECTURE / OPS SPEC]` — **SSOT for Decision Tree Data Structure, Structural Invariants & AI JSON Contract**
> - **Related Feature Spec**: [`docs/features/FEATURE-DECISION-TREE.md`](../features/FEATURE-DECISION-TREE.md) (functional requirements & permissions)
> - **Implementation Status**: Implemented in `backend/src/modules/case/` (`CaseTreeValidator`) and `ai-service/app/generation/schemas/` (3-color DFS)
> - **Source of Truth**: Proposal V1.2 (`docs/C1SE_65-EduBranch-AI-Proposal_V1.2.docx`)

---

## 1. Overview

The decision tree is the domain structure powering `BRANCHING_STUDY` mode in EduBranch AI (`learning_mode = 'REVIEW_STUDY'` cases use `context_text` and `problem_text` with `root_node_id = NULL`). A Branching Study `Case` is composed of `CaseNode` situations connected by directed `CaseOption` branches.

## 2. Entity Model

```mermaid
erDiagram
    CASE ||--o{ CASE_NODE : "contains"
    CASE }o--|| CASE_NODE : "root_node_id (Branching only)"
    CASE_NODE ||--o{ CASE_OPTION : "offers (2-4 unless terminal)"
    CASE_OPTION }o--o| CASE_NODE : "next_node_id (required in a valid graph)"

    CASE {
        uuid id PK
        string title
        text description
        uuid course_id FK
        uuid created_by FK
        string learning_mode "BRANCHING_STUDY | REVIEW_STUDY"
        text context_text "Review Study background"
        text problem_text "Review Study prompt"
        string status "DRAFT | REVIEWED | APPROVED | PUBLISHED"
        int version
        uuid root_node_id FK
    }

    CASE_NODE {
        uuid id PK
        uuid case_id FK
        text situation "Scenario presented to student"
        boolean is_terminal "True = leaf outcome node"
        int node_index
    }

    CASE_OPTION {
        uuid id PK
        uuid node_id FK
        text text "Decision option label"
        text consequence "Lecturer-authored outcome; revealed ONLY in Phase 2 Journey Review"
        uuid next_node_id FK "Same-case target; nullable storage for compatibility only"
    }
```

> **CRITICAL PEDAGOGICAL RULE (`FND §6.2`, `INV-02`, `INV-03`)**: `CaseOption.consequence` MUST NEVER be displayed immediately after selecting an option during **Phase 1 Experience**. All selected consequences are revealed exclusively during **Phase 2 Journey Review** after reaching a terminal node.

## 3. Structural Invariants

1. **No orphan nodes**: Every node (except root) must be reachable from rootNode
2. **No invalid references**: next_node_id must refer to a CaseNode in the same Case
3. **No cycles**: DFS 3-color cycle detection must pass before case can be saved
4. **At least one terminal**: Every valid decision graph must contain at least two nodes (root plus child) and a reachable explicit terminal node with zero options; each decision has 2–4 options with non-null same-case targets
5. **Root node is valid**: root_node_id must point to an existing CaseNode in the Case

## 4. JSON Representation (AI Output Format)

```json
{
  "title": "Supply Chain Ethics Dilemma",
  "description": "A case study on ethical sourcing decisions.",
  "root_node_index": 0,
  "nodes": [
    {
      "situation": "Your company discovers unethical supplier practices. Which documented alternative do you choose?",
      "options": [
        {
          "text": "Immediately terminate the contract",
          "consequence": "Immediate supply disruption but a clear ethical commitment.",
          "next_node_index": 1
        },
        {
          "text": "Require a documented independent supplier audit",
          "consequence": "Supplier relations continue during a closely monitored audit.",
          "next_node_index": 2
        }
      ]
    },
    {
      "situation": "The contract ends and the company manages a transparent transition to another supplier.",
      "options": []
    },
    {
      "situation": "The independent audit establishes a monitored corrective action plan with the supplier.",
      "options": []
    }
  ]
}
```

## 5. Case Lifecycle Flow

```mermaid
stateDiagram-v2
    [*] --> DRAFT: AI Generator or Manual Draft
    DRAFT --> REVIEWED: Lecturer inspects & saves edits
    REVIEWED --> DRAFT: Revert for rework
    REVIEWED --> APPROVED: Lecturer approves content & DAG
    DRAFT --> APPROVED: Direct approve if valid
    APPROVED --> DRAFT: Unapprove / revert for rework
    APPROVED --> PUBLISHED: Lecturer publishes (INV-01 gate opens)
    PUBLISHED --> [*]
```

> **Post-Publish Editing (`OPD-007`, decided 2026-11-27)**: case versioning is **Post-MVP**. In the MVP a `PUBLISHED` case that has at least one attempt cannot return to `DRAFT` (D5), so its tree cannot be edited; a case without attempts can still be reverted and edited. See [`PO-SCOPE-DECISIONS.md`](../mvp-scope/PO-SCOPE-DECISIONS.md) PSD-11.

Students can ONLY see cases in PUBLISHED status.
