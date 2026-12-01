# Feature: Branching Decision Tree Domain Model

> **Terminal A — PO 2026-11-30, spec016 G1–G6/G7 approved.** Valid Branching Study graphs contain a root and at least one child, reachable explicit outcome nodes (`is_terminal = TRUE`, zero outgoing options), and 2–4 choices per decision. Every choice targets a node in the same case; NULL/omitted targets do not complete an attempt. SQL nullable columns remain unchanged for compatibility; no automatic legacy-data repair is authorized. This correction does not approve unrelated scope or claim merged/verified release status.

> - **Document Class**: `[LIVING FEATURE SPEC]`

> **Authoritative Traceability**: Items 12, 13, 14, 15, 16 (Proposal Section 2 p. 6, Section 4 p. 7, Section 9 p. 13)
> **Target Package / Module**: Backend `case/` · AI Service `generation/schemas/` · Frontend `pages/cases/` (ReactFlow canvas & node editor)

---

## 1. Purpose
Defines the mathematical and relational domain structure of the **Branching Decision Tree** — the structural mechanism powering the **Branching Study** learning mode in EduBranch AI. The decision tree models sequential decision-making under uncertainty through structured nodes (`Situation`), directed transitions (`Options`), pre-authored outcomes (`Consequences`), and a terminal outcome (`Outcome Node`).

> **Scope Clarification**: The Decision Tree domain model (`case_nodes`, `case_options`) belongs **exclusively** to **Branching Study** (`learning_mode = 'BRANCHING_STUDY'`). It is **one of two learning modes** in EduBranch AI — not the defining feature of the entire platform. Cases with `learning_mode = 'REVIEW_STUDY'` do not use decision trees.
>
> The decision tree is a **structural mechanism** — it determines how nodes, options, and consequences are connected. The pedagogical value comes from students experiencing the journey and analyzing their decisions in the REVIEW phase.


---

## 2. Actors
- **Lecturer**: Reviews, edits, re-links, or authors decision tree nodes and options.
- **Student**: Navigates the decision tree consecutively in the Branching Case Player.
- **AI Generator**: Synthesizes the initial decision tree topology.
- **System Validator**: Enforces graph invariants (DAG structure, reachability, terminal nodes).

---

## 3. Scope
- Domain entity representation for `Case`, `CaseNode`, and `CaseOption`.
- Graph integrity rules and cycle detection algorithms.
- Node relationships: root node, intermediate dilemma nodes, terminal outcome nodes.
- Option relationships: text, consequence, and `next_node_id` foreign key references.
- Transformation between relational database records, JSON API payloads, and ReactFlow graph objects.

---

## 4. Functional Requirements
- **FR-TREE-01**: A `Case` shall be composed of one root `CaseNode` and one or more child `CaseNode` elements.
- **FR-TREE-02**: A `CaseNode` shall represent a scenario or situation (`situation: TEXT`) presented to the student.
- **FR-TREE-03**: A non-terminal `CaseNode` shall have between 2 and 4 `CaseOption` choices.
- **FR-TREE-04**: Each `CaseOption` shall contain:
  - Decision text (`option_text: TEXT`) describing the action taken.
  - Consequence (`consequence: TEXT`) describing the pre-authored outcome of choosing that option (withheld during Phase 1 Experience; revealed ONLY in Phase 2 Journey Review per `INV-03`).
  - Next node pointer (`next_node_id: UUID`) to a node in the same case for every valid choice. An explicit terminal node has zero choices; database nullability is retained only for compatibility/inventory.
- **FR-TREE-05**: A terminal `CaseNode` (`is_terminal = TRUE`) shall have zero outgoing options and represents the conclusion of the case study path.
- **FR-TREE-06**: The system shall validate graph integrity whenever a tree is generated or modified:
  - **Acyclic Property**: No directed path may loop back to a previously visited node.
  - **Reachability**: Every node in the tree must be reachable by at least one path from the root node.
  - **Terminal Existence**: At least one path from the root node must reach a terminal node.
  - **Referential Integrity**: `next_node_id` must reference a node within the same `Case`.

---

## 5. Main Flow
1. **Creation**: The AI Service or Lecturer defines nodes and options with relative indexing.
2. **Validation**: Graph integrity validation runs (3-color DFS cycle detection, reachability from `root_node_id`, and terminal path validation in `validate_decision_tree_graph` and `CaseTreeValidator`).
3. **Persistence**:
   - Save `Case` record.
   - Batch-save `CaseNode` records.
   - Batch-save `CaseOption` records with foreign keys pointing to `CaseNode.id`.
   - Update `Case.root_node_id` to point to the designated initial node.
4. **Rendering**: Frontend transforms the relational structure into ReactFlow `nodes` and `edges` for visualization in the Lecturer Case Review editor (`/lecturer/cases/:caseId/review`).
5. **Traversal**: In a Branching Study attempt, student choices advance the attempt pointer (`current_node_id = option.next_node_id`).

---

## 6. Inputs
- Case Node Payload: `situation` (string), `is_terminal` (boolean), `options` (array of option objects).
- Case Option Payload: `text` (string), `consequence` (string), `next_node_id` (required same-case UUID). AI wire nodes require an explicit `options` array; only `options: []` denotes a terminal node.

---

## 7. Outputs
- Relational entities or serialized tree JSON format.
- Graph validation result: `{ is_valid: boolean, errors: string[] }`.

---

## 8. Business Rules
- **BR-TREE-01**: The database domain model is the absolute source of truth for the decision tree; visual graph coordinates (x, y) are presentation metadata only.
- **BR-TREE-02**: Terminal A requires an explicit outcome node (`is_terminal = TRUE`, zero options). A NULL/missing option target is invalid and must not complete the attempt or record the decision node as its outcome.
- **BR-TREE-03**: Orphan nodes (unreachable from the root) are strictly forbidden; if a lecturer deletes an intermediate node, all dangling options must be re-linked or flagged.
- **BR-TREE-04**: Direct self-loops (`node.option.next_node_id == node.id`) are strictly prohibited.

---

## 9. Permissions
- Edit Tree: Restricted to the Lecturer who owns the Course.
- Read Tree Structure: Lecturer (all statuses); Student (only in `PUBLISHED` status, navigated one node at a time).

---

## 10. Dependencies
- PostgreSQL tables `cases`, `case_nodes`, `case_options`.
- ReactFlow library for client-side rendering.

---

## 11. Data Involved

> Canonical schema & AI JSON contract: [`docs/architecture/DECISION-TREE-MODEL.md`](../architecture/DECISION-TREE-MODEL.md).

```mermaid
erDiagram
    CASE ||--o{ CASE_NODE : "contains (Branching only)"
    CASE_NODE ||--o{ CASE_OPTION : "has options"
    CASE_OPTION }o--o| CASE_NODE : "next_node_id"
```
- Foreign key `case_options.next_node_id REFERENCES case_nodes(id)` enforces relational consistency.

---

## 12. Error / Edge Cases
- Invalid `next_node_id`: If an option references a non-existent node or a node belonging to a different case, throw `ValidationException`.
- Circular dependency: DFS 3-color traversal detects visited nodes in active branch; throws `CycleDetectedException`.
- Missing terminal node: If all branches loop or have invalid pointers, validation fails with "No valid terminal outcome found".

---

## 13. Out of Scope
- Dynamic runtime tree generation during a student's active branching attempt (tree must be static and pre-approved).
- Multi-user real-time branching (where student A's decision alters student B's scenario).

---

## 14. Related Documentation
- [`docs/requirements/REQUIREMENT-TRACEABILITY.md`](../requirements/REQUIREMENT-TRACEABILITY.md) (Items 12, 13, 14, 15, 16)
- [`docs/architecture/DECISION-TREE-MODEL.md`](../architecture/DECISION-TREE-MODEL.md)
- [`docs/features/FEATURE-CASE-REVIEW.md`](FEATURE-CASE-REVIEW.md)
- [`docs/features/FEATURE-BRANCHING-STUDY.md`](FEATURE-BRANCHING-STUDY.md)

---

## 15. Implementation Status
**Implemented** *(bản sửa đối chiếu cạnh `null` / `BE-017` đang **OPEN** tại PR `#103`)*
*(Backend `backend/src/modules/case/` with `CaseTreeValidator`, schema tables `cases`, `case_nodes`, `case_options`, AI Service 3-color DFS validator `decision_tree.py` / `tree_validator.py`, và frontend ReactFlow editor đã có trên `develop`. Bản sửa đồng bộ quy tắc cạnh đích `null` giữa `findTreeViolation` (`BE-017`) và hợp đồng AI đang **OPEN** tại PR `#103` — trước đó theo dõi tại ticket phụ nay đã gộp về `QA-008` `EBA-47`; quy tắc mở nếu còn vướng phạm vi vẫn chờ PO chốt.)*
