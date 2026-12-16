import { randomUUID } from "crypto";
import { Pool } from "pg";
import { ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { MigrationRunner } from "../src/common/database/migration-runner";
import { DatabaseService } from "../src/common/database/database.service";
import { CaseService } from "../src/modules/case/case.service";
import { CourseService } from "../src/modules/course/course.service";
import { BranchingAttemptService } from "../src/modules/branching-attempt/branching-attempt.service";
import { ReviewStudyService } from "../src/modules/review-study/review-study.service";

describe("Case retention and academic year", () => {
  const config = {
    host: process.env.POSTGRES_HOST || "localhost",
    port: Number(process.env.POSTGRES_PORT || 5432),
    user: process.env.POSTGRES_USER || "edubranch",
    password: process.env.POSTGRES_PASSWORD,
  };
  const name = "retention_" + randomUUID().replace(/-/g, "");
  const admin = new Pool({ ...config, database: "postgres" });
  const pool = new Pool({ ...config, database: name });
  const db = { query: pool.query.bind(pool), getClient: () => pool.connect() } as unknown as DatabaseService;
  const service = new CaseService(db, {} as never);
  const courses = new CourseService(db);
  const owner = randomUUID(), student = randomUUID();
  let courseId: string;
  let created = false;

  beforeAll(async () => {
    await admin.query(`CREATE DATABASE ${name}`);
    created = true;
    await new MigrationRunner(pool).run();
    await pool.query("INSERT INTO subject_catalog(code, name) VALUES ('LAW', 'Test LAW') ON CONFLICT DO NOTHING");
    await pool.query(`INSERT INTO users (id,email,password_hash,full_name,role) VALUES
      ($1,'l@example.test','unused','Lecturer','LECTURER'), ($2,'s@example.test','unused','Student','STUDENT')`,
      [owner, student]);
    const course = await courses.createCourse(owner, { name: "Law", courseCode: "LAW", academicYear: 2026 });
    courseId = course.id;
    await pool.query("INSERT INTO course_enrollments(id,course_id,student_id,enrolled_at) VALUES ($1,$2,$3,NOW())",
      [randomUUID(),courseId,student]);
    expect(course.academic_year).toBe(2026);
  }, 60000);

  afterAll(async () => {
    await pool.end();
    if (created) await admin.query(`DROP DATABASE ${name}`);
    await admin.end();
  });

  async function addCase(mode: string, group?: string) {
    const id = randomUUID();
    await pool.query(`INSERT INTO cases
      (id,title,course_id,created_by,status,learning_mode,case_group_id,version)
      VALUES ($1,'Retention',$2,$3,$4,$5,$6,$7)`,
      [id, courseId, owner, group ? "DRAFT" : "PUBLISHED", mode, group ?? id, group ? 2 : 1]);
    return id;
  }

  it("updates the year and keeps unassigned legacy courses distinguishable", async () => {
    await courses.updateCourse(courseId, owner, { courseCode: "LAW", academicYear: 2025 });
    expect((await courses.getCoursesByLecturer(owner))[0].academic_year).toBe(2025);
    const other = await courses.createCourse(owner, { name: "Law", courseCode: "LAW" });
    expect(other.academic_year).toBeNull();
  });

  it("requires ownership and the current version to delete an unused family", async () => {
    const first = await addCase("BRANCHING_STUDY");
    const second = await addCase("BRANCHING_STUDY", first);
    await expect(service.manageFamily(second, randomUUID(), "delete")).rejects.toThrow(ForbiddenException);
    await expect(service.manageFamily(first, owner, "delete")).rejects.toThrow(ConflictException);
    await service.manageFamily(second, owner, "delete");
    expect((await pool.query("SELECT id FROM cases WHERE case_group_id=$1", [first])).rowCount).toBe(0);
  });

  it("retains a concurrent first attempt on an older version and blocks new attempts until restored", async () => {
    const first = await addCase("BRANCHING_STUDY");
    const second = await addCase("BRANCHING_STUDY", first);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT id FROM cases WHERE id=$1 FOR UPDATE", [first]);
      await client.query("INSERT INTO branching_attempts(student_id,case_id,attempt_number) VALUES ($1,$2,1)", [student, first]);
      const deletion = service.manageFamily(second, owner, "delete");
      const blocked = expect(deletion).rejects.toThrow(ConflictException);
      const { rows: [locker] } = await client.query("SELECT pg_backend_pid() AS pid");
      let waiting = false;
      for (let n = 0; n < 100 && !waiting; n++) {
        const result = await pool.query(
          "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND $1 = ANY(pg_blocking_pids(pid))) AS waiting",
          [locker.pid],
        );
        waiting = result.rows[0].waiting;
        if (!waiting) await new Promise((resolve) => setTimeout(resolve, 10));
      }
      await client.query("COMMIT");
      await blocked;
      expect(waiting).toBe(true);
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
    await service.manageFamily(second, owner, "archive");
    const actor = { id: owner, role: "LECTURER" };
    const learner = { id: student, role: "STUDENT" };
    expect(await service.getCasesByCourse(courseId, learner)).toHaveLength(0);
    await expect(service.getCasesByCourse(courseId, learner, true)).rejects.toThrow(ForbiddenException);
    await expect(service.manageFamily(second, randomUUID(), "restore")).rejects.toThrow(ForbiddenException);
    await expect(service.manageFamily(second, owner, "delete")).rejects.toThrow(ConflictException);
    expect(await service.getCasesByCourse(courseId, actor)).toHaveLength(0);
    expect(await service.getCasesByCourse(courseId, actor, true)).toHaveLength(2);
    await expect(new BranchingAttemptService(db).startAttempt(first, student)).rejects.toThrow(NotFoundException);
    await expect(service.getCaseById(first, "STUDENT", student)).resolves.toMatchObject({ id: first, archived_at: expect.anything() });
    await expect(service.getCaseById(first, "STUDENT", randomUUID())).rejects.toThrow(ForbiddenException);
    await service.manageFamily(second, owner, "restore");
    const visible = await service.getCasesByCourse(courseId, actor);
    expect(visible).toHaveLength(2);
    expect(visible.every((item) => item.has_student_activity)).toBe(true);
    expect(await service.getCasesByCourse(courseId, learner)).toHaveLength(1);
    expect((await pool.query("SELECT id FROM branching_attempts WHERE case_id=$1", [first])).rowCount).toBe(1);
  });

  it("preserves Review Study submissions and prevents new submissions when archived", async () => {
    const id = await addCase("REVIEW_STUDY");
    await pool.query(`INSERT INTO review_study_submissions(student_id,case_id,proposed_solution,reasoning_text)
      VALUES ($1,$2,'A possible solution','Supporting reasoning')`, [student,id]);
    await expect(service.manageFamily(id, owner, "delete")).rejects.toThrow(ConflictException);
    await service.manageFamily(id, owner, "archive");
    await expect(new ReviewStudyService(db).submit(id, randomUUID(), {
      proposedSolution: "New solution", reasoningText: "New reasoning",
    })).rejects.toThrow(NotFoundException);
    expect((await pool.query("SELECT id FROM review_study_submissions WHERE case_id=$1", [id])).rowCount).toBe(1);
  });
});
