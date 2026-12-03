import { CaseService } from "./case.service";

/** Spec 007 AC-A9: case generation and status changes are written to the activity log. */
describe("CaseService — activity log (BE-032)", () => {
  const owner = "lect-1";
  const audit = { record: jest.fn().mockResolvedValue(undefined) };

  beforeEach(() => audit.record.mockClear());

  /** Ownership read via db.query; the status write runs in a transaction that locks the case row (D5). */
  const statusDb = (row: { status: string }) => {
    const client = {
      query: jest.fn(async (sql: string) => (sql.includes("FOR UPDATE") ? { rows: [{ status: row.status }] } : { rows: [] })),
      release: jest.fn(),
    };
    return {
      query: jest.fn(async (sql: string) => (sql.startsWith("SELECT c.id") ? { rows: [row] } : { rows: [] })),
      getClient: jest.fn(async () => client),
    };
  };

  it("logs CASE_GENERATION_FAILED with duration and HTTP code when the AI call fails, then rethrows", async () => {
    const db = {
      query: jest.fn(async (sql: string) => {
        if (sql.includes("FROM users")) return { rows: [{ id: owner }] };
        if (sql.includes("FROM teaching_materials")) {
          return {
            rows: [
              { id: "m-1", course_id: "c-1", processing_status: "COMPLETED", chunk_count: 2, indexed_chunk_count: 2 },
            ],
          };
        }
        return { rows: [{ id: "c-1", is_active: true }] };
      }),
    };
    const err = Object.assign(new Error("upstream"), { getStatus: () => 504 });
    const ai = { generateCase: jest.fn().mockRejectedValue(err) };
    const service = new CaseService(db as any, ai as any, audit as any);

    await expect(service.generateCase("c-1", owner, { materialIds: ["m-1"] })).rejects.toBe(err);
    expect(audit.record).toHaveBeenCalledTimes(1);
    const event = audit.record.mock.calls[0][0];
    expect(event).toMatchObject({ type: "CASE_GENERATION_FAILED", outcome: "ERROR", actorId: owner });
    expect(event.meta).toMatchObject({ courseId: "c-1", errorCode: "HTTP_504" });
    expect(typeof event.meta.durationMs).toBe("number");
  });

  it("logs CASE_STATUS_CHANGED only when the status really changes", async () => {
    const row = { id: "k-1", status: "DRAFT", learning_mode: "BRANCHING_STUDY", lecturer_id: owner };
    const db = statusDb(row);
    const service = new CaseService(db as any, {} as any, audit as any);

    await service.updateCaseStatus("k-1", owner, "REVIEWED");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ type: "CASE_STATUS_CHANGED", targetId: "k-1", meta: { from: "DRAFT", to: "REVIEWED" } }),
    );

    audit.record.mockClear();
    await service.updateCaseStatus("k-1", owner, "DRAFT");
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("works without an audit service (existing module wiring and tests)", async () => {
    const row = { id: "k-1", status: "DRAFT", learning_mode: "BRANCHING_STUDY", lecturer_id: owner };
    const db = statusDb(row);
    await expect(new CaseService(db as any, {} as any).updateCaseStatus("k-1", owner, "REVIEWED")).resolves.toEqual({
      id: "k-1",
      status: "REVIEWED",
    });
  });

  it("does not emit CASE_GENERATED audit event on manual REVIEW_STUDY creation (V7 CHECK safe)", async () => {
    const client = {
      query: jest.fn(async (sql: string) => (sql.includes("FOR SHARE") ? { rows: [{ is_active: true }] } : { rows: [] })),
      release: jest.fn(),
    };
    const db = {
      query: jest.fn(async (sql: string) => {
        if (sql.includes("FROM courses")) return { rows: [{ id: "c-1", is_active: true }] };
        if (sql.includes("FROM cases c")) return { rows: [{ id: "k-manual", status: "DRAFT", learning_mode: "REVIEW_STUDY", lecturer_id: owner }] };
        return { rows: [] };
      }),
      getClient: jest.fn(async () => client),
    };
    const service = new CaseService(db as any, {} as any, audit as any);

    await service.createCase(owner, { courseId: "c-1", learningMode: "REVIEW_STUDY", title: "Manual Case" });
    expect(audit.record).not.toHaveBeenCalled();
  });
});
