import { INVITE_HOURS } from "./dto/rotate-invite.dto";
import { SubjectDto } from "./dto/subject.dto";
import { handleOfferingConflict } from "./course-conflict";
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  GoneException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { DatabaseService } from "../../common/database/database.service";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";
import { randomUUID, randomInt } from "crypto";

export function generateInviteCode(length = 8): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += chars.charAt(randomInt(0, chars.length));
  }
  return code;
}

const LECTURER_COURSE_ENRICHED_SELECT = `
  courses.id, courses.name, courses.description, courses.course_code, courses.academic_year, courses.section_code, courses.semester, courses.lecturer_id,
  courses.is_active AS active, courses.is_active, courses.created_at, courses.updated_at,
  (SELECT COUNT(*)::int FROM course_enrollments ce WHERE ce.course_id = courses.id) AS enrolled_count,
  (SELECT COUNT(*)::int FROM teaching_materials tm WHERE tm.course_id = courses.id) AS materials_count,
  (SELECT COUNT(*)::int FROM teaching_materials tm WHERE tm.course_id = courses.id AND tm.processing_status = 'COMPLETED') AS materials_ready,
  (SELECT COUNT(*)::int FROM document_chunks dc WHERE dc.course_id = courses.id) AS total_chunks,
  (SELECT COUNT(DISTINCT cs.case_group_id)::int FROM cases cs WHERE cs.archived_at IS NULL AND cs.course_id = courses.id) AS cases_count,
  (SELECT COUNT(DISTINCT cs.case_group_id)::int FROM cases cs WHERE cs.archived_at IS NULL AND cs.course_id = courses.id AND cs.status = 'PUBLISHED' AND cs.archived_at IS NULL) AS published_cases_count,
  (SELECT COUNT(DISTINCT cs.case_group_id)::int
     FROM cases cs
    WHERE cs.archived_at IS NULL AND cs.course_id = courses.id
      AND NOT EXISTS (
        SELECT 1 FROM cases p
         WHERE p.course_id = courses.id
           AND p.case_group_id = cs.case_group_id
           AND p.status = 'PUBLISHED'
      )) AS draft_cases_count,
  (SELECT COUNT(DISTINCT cs.case_group_id)::int
     FROM cases cs
    WHERE cs.archived_at IS NULL AND cs.course_id = courses.id
      AND cs.status <> 'PUBLISHED'
      AND EXISTS (
        SELECT 1 FROM cases p
         WHERE p.course_id = courses.id
           AND p.case_group_id = cs.case_group_id
           AND p.status = 'PUBLISHED'
      )) AS unpublished_versions_count,
  ((SELECT COUNT(*)::int FROM branching_attempts ba JOIN cases cs ON cs.id = ba.case_id WHERE cs.archived_at IS NULL AND cs.course_id = courses.id)
   + (SELECT COUNT(*)::int FROM review_study_submissions rss JOIN cases cs ON cs.id = rss.case_id WHERE cs.archived_at IS NULL AND cs.course_id = courses.id)) AS attempts_count
`;

@Injectable()
export class CourseService {
  private readonly logger = new Logger(CourseService.name);

  constructor(private readonly db: DatabaseService) {}

  async listSubjects(includeInactive: boolean, userId: string) {
    return (await this.db.query(
      `SELECT code, name, active FROM subject_catalog
        WHERE $1 OR (active AND subject_available_to(code, $2)) ORDER BY code`,
      [includeInactive, userId],
    )).rows;
  }

  async saveSubject(dto: SubjectDto) {
    const result = await this.db.query(
      `INSERT INTO subject_catalog(code, name, active) VALUES ($1, $2, $3)
       ON CONFLICT (code) DO UPDATE SET name = excluded.name, active = excluded.active
       RETURNING code, name, active`,
      [dto.code, dto.name, dto.active],
    );
    return result.rows[0];
  }

  async createCourse(lecturerId: string, dto: CreateCourseDto) {
    const trimmedCode = (dto.courseCode ?? "").trim().toUpperCase();
    if (!trimmedCode) {
      throw new BadRequestException("Course code is required");
    }
    const courseId = randomUUID();
    const result = await this.db.query(
      `INSERT INTO courses (id, name, description, course_code, lecturer_id, academic_year, section_code, semester)
       SELECT $1, $2, $3, $4::varchar, $5, $6, $7, $8 FROM subject_catalog WHERE code = $4 AND active AND subject_available_to(code, $5)
       RETURNING id, name, description, course_code, academic_year, section_code, semester, lecturer_id, is_active AS active, is_active, created_at, updated_at`,
      [courseId, dto.name.trim(), dto.description ?? null, trimmedCode, lecturerId, dto.academicYear ?? null,
        dto.sectionCode ?? null, dto.semester ?? null],
    ).catch(handleOfferingConflict);
    if (!result.rows.length) throw new BadRequestException("Select an active subject");
    this.logger.log(`Course created: ${courseId} by lecturer ${lecturerId}`);
    return result.rows[0];
  }

  async getCoursesByLecturer(lecturerId: string, includeArchived = false) {
    const sql = includeArchived
      ? `SELECT ${LECTURER_COURSE_ENRICHED_SELECT}
         FROM courses
         WHERE lecturer_id = $1
         ORDER BY created_at DESC`
      : `SELECT ${LECTURER_COURSE_ENRICHED_SELECT}
         FROM courses
         WHERE lecturer_id = $1 AND is_active = TRUE
         ORDER BY created_at DESC`;
    const result = await this.db.query(sql, [lecturerId]);
    return result.rows;
  }

  async getCourseById(courseId: string) {
    const result = await this.db.query(
      `SELECT id, name, description, course_code, academic_year, section_code, semester, lecturer_id, is_active AS active, is_active, created_at, updated_at
       FROM courses
       WHERE id = $1`,
      [courseId],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
    return result.rows[0];
  }

  async getCourseForViewer(courseId: string, user?: { id?: string; role?: string }) {
    const role = user?.role;
    const userId = user?.id;
    if (role !== "ADMIN" && role !== "LECTURER" && role !== "STUDENT") {
      throw new ForbiddenException("Access denied");
    }
    if (role !== "ADMIN" && !userId) {
      throw new ForbiddenException("Access denied");
    }

    if (role === "ADMIN") {
      const result = await this.db.query(
        `SELECT ${LECTURER_COURSE_ENRICHED_SELECT}
         FROM courses
         WHERE id = $1`,
        [courseId],
      );
      if (result.rows.length === 0) {
        throw new NotFoundException(`Course ${courseId} not found`);
      }
      return result.rows[0];
    }

    if (role === "LECTURER") {
      const result = await this.db.query(
        `SELECT ${LECTURER_COURSE_ENRICHED_SELECT}
         FROM courses
         WHERE id = $1 AND lecturer_id = $2`,
        [courseId, userId],
      );
      if (result.rows.length === 0) {
        const existsRes = await this.db.query("SELECT id FROM courses WHERE id = $1", [courseId]);
        if (existsRes.rows.length === 0) {
          throw new NotFoundException(`Course ${courseId} not found`);
        }
        throw new ForbiddenException("You can only view your own courses");
      }
      return result.rows[0];
    }

    const result = await this.db.query(
      `SELECT c.id, c.name, c.description, c.course_code, c.academic_year, c.section_code, c.semester,
              c.is_active AS active, c.is_active, c.created_at, c.updated_at,
              ce.enrolled_at,
              (SELECT u.full_name FROM users u WHERE u.id = c.lecturer_id) AS lecturer_name,
              (SELECT COUNT(*)::int
                 FROM (
                   SELECT DISTINCT ON (cs.case_group_id) cs.id
                     FROM cases cs
                    WHERE cs.course_id = c.id AND cs.status = 'PUBLISHED' AND cs.archived_at IS NULL
                    ORDER BY cs.case_group_id,
                             (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = $2)
                              OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = $2)) DESC,
                             cs.version DESC
                 ) rep_pub) AS published_cases_count,
              (SELECT COUNT(*)::int
                 FROM (
                   SELECT DISTINCT ON (cs.case_group_id)
                          cs.id,
                          (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = $2 AND ba.is_completed = TRUE)
                           OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = $2)) AS is_completed
                     FROM cases cs
                    WHERE cs.course_id = c.id AND cs.status = 'PUBLISHED' AND cs.archived_at IS NULL
                    ORDER BY cs.case_group_id,
                             (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = $2)
                              OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = $2)) DESC,
                             cs.version DESC
                 ) rep_done
                WHERE rep_done.is_completed = TRUE) AS completed_cases_count
       FROM courses c
       JOIN course_enrollments ce ON ce.course_id = c.id AND ce.student_id = $2
       WHERE c.id = $1`,
      [courseId, userId],
    );
    if (result.rows.length === 0) {
      const existsRes = await this.db.query("SELECT id FROM courses WHERE id = $1", [courseId]);
      if (existsRes.rows.length === 0) {
        throw new NotFoundException(`Course ${courseId} not found`);
      }
      throw new ForbiddenException("You do not have access to this course");
    }
    return result.rows[0];
  }

  async updateCourse(courseId: string, lecturerId: string, dto: UpdateCourseDto) {
    const course = await this.getCourseById(courseId);

    if (course.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only edit your own courses");
    }

    if (course.is_active === false) {
      throw new ConflictException({
        statusCode: 409,
        error: "Conflict",
        message: "Archived course cannot be edited until restored",
        code: "COURSE_ARCHIVED_READ_ONLY",
      });
    }

    const updates: string[] = [];
    const params: any[] = [];
    let i = 1;

    if (dto.name !== undefined) {
      updates.push(`name = $${i++}`);
      params.push(dto.name.trim());
    }
    if (dto.description !== undefined) {
      updates.push(`description = $${i++}`);
      params.push(dto.description);
    }
    if (dto.sectionCode !== undefined) {
      updates.push(`section_code = $${i++}`);
      params.push(dto.sectionCode);
    }
    if (dto.semester !== undefined) {
      updates.push(`semester = $${i++}`);
      params.push(dto.semester);
    }
    if (dto.academicYear !== undefined) {
      updates.push(`academic_year = $${i++}`);
      params.push(dto.academicYear);
    }
    let subjectCheck = "";
    if (dto.courseCode !== undefined) {
      const trimmedCode = dto.courseCode.trim().toUpperCase();
      if (!trimmedCode) {
        throw new BadRequestException("Course code is required");
      }
      subjectCheck = ` AND (upper(btrim(course_code)) = $${i}::varchar OR
        EXISTS (SELECT 1 FROM subject_catalog WHERE code = $${i} AND active AND subject_available_to(code, courses.lecturer_id)))`;
      updates.push(`course_code = $${i++}`);
      params.push(trimmedCode);
    }

    if (updates.length === 0) return course;

    updates.push(`updated_at = NOW()`);
    params.push(courseId);

    const result = await this.db.query(
      `UPDATE courses SET ${updates.join(", ")} WHERE id = $${i}${subjectCheck}
       RETURNING id, name, description, course_code, academic_year, section_code, semester, lecturer_id, is_active AS active, is_active, created_at, updated_at`,
      params,
    ).catch(handleOfferingConflict);
    if (!result.rows.length) throw new BadRequestException("Select an active subject");
    return result.rows[0];
  }

  async archiveCourse(courseId: string, lecturerId: string) {
    const course = await this.getCourseById(courseId);

    if (course.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only archive your own courses");
    }

    if (course.is_active === false) {
      return course;
    }

    const result = await this.db.query(
      `UPDATE courses SET is_active = FALSE, updated_at = NOW() WHERE id = $1
       RETURNING id, name, description, course_code, academic_year, section_code, semester, lecturer_id, is_active AS active, is_active, created_at, updated_at`,
      [courseId],
    );
    this.logger.log(`Course archived: ${courseId} by lecturer ${lecturerId}`);
    return result.rows[0];
  }

  async restoreCourse(courseId: string, lecturerId: string) {
    const course = await this.getCourseById(courseId);

    if (course.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only restore your own courses");
    }

    if (course.is_active === true) {
      return course;
    }

    const result = await this.db.query(
      `UPDATE courses SET is_active = TRUE, updated_at = NOW() WHERE id = $1
       RETURNING id, name, description, course_code, academic_year, section_code, semester, lecturer_id, is_active AS active, is_active, created_at, updated_at`,
      [courseId],
    ).catch(handleOfferingConflict);
    this.logger.log(`Course restored: ${courseId} by lecturer ${lecturerId}`);
    return result.rows[0];
  }

  async getInviteCode(courseId: string, lecturerId: string) {
    const result = await this.db.query(
      `SELECT lecturer_id, invite_code, invite_expires_at,
              (invite_code_active AND invite_expires_at > clock_timestamp()) IS TRUE AS invite_code_active
         FROM courses WHERE id = $1`,
      [courseId],
    );
    if (result.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
    const course = result.rows[0];
    if (course.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only manage invite codes for your own courses");
    }

    return {
      inviteCode: course.invite_code || null,
      isActive: Boolean(course.invite_code && course.invite_code_active),
      expiresAt: course.invite_code ? course.invite_expires_at : null,
    };
  }

  async getOrGenerateInviteCode(courseId: string, lecturerId: string) {
    return this.getInviteCode(courseId, lecturerId);
  }

  async rotateInviteCode(courseId: string, lecturerId: string, hours = 2) {
    if (!INVITE_HOURS.includes(hours)) throw new BadRequestException("Invalid invite duration");
    const course = await this.getCourseById(courseId);
    if (course.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only rotate invite codes for your own courses");
    }
    if (course.is_active === false) {
      throw new ConflictException("Course is archived");
    }

    const maxRetries = 5;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const newCode = generateInviteCode();
      try {
        const rotated = await this.db.query(
          `UPDATE courses SET invite_code = $1, invite_code_active = TRUE, updated_at = NOW(),
             invite_expires_at = clock_timestamp() + $3::int * interval '1 hour'
           WHERE id = $2 AND lecturer_id = $4 AND is_active
           RETURNING invite_expires_at`,
          [newCode, courseId, hours, lecturerId],
        );
        if (!rotated.rows.length) throw new ConflictException("Course is archived");
        this.logger.log(`Invite code rotated for course ${courseId}`);
        return { inviteCode: newCode, isActive: true, expiresAt: rotated.rows[0].invite_expires_at };
      } catch (err: any) {
        if (err?.code === "23505" && attempt < maxRetries - 1) {
          continue;
        }
        if (err?.code === "23505") {
          throw new ConflictException("Failed to generate a unique invite code, please try again");
        }
        throw err;
      }
    }
    throw new ConflictException("Failed to generate a unique invite code, please try again");
  }

  async disableInviteCode(courseId: string, lecturerId: string) {
    const course = await this.getCourseById(courseId);
    if (course.lecturer_id !== lecturerId) {
      throw new ForbiddenException("You can only disable invite codes for your own courses");
    }

    const result = await this.db.query(
      `UPDATE courses SET invite_code_active = FALSE, updated_at = NOW() WHERE id = $1
       RETURNING invite_code, invite_code_active`,
      [courseId],
    );
    this.logger.log(`Invite code disabled for course ${courseId}`);
    const row = result.rows[0];
    return { inviteCode: row?.invite_code || null, isActive: false };
  }

  async enrollStudentByInviteCode(studentId: string, inviteCode: string) {
    const trimmed = (inviteCode || "").trim().toUpperCase();
    if (!trimmed) {
      throw new BadRequestException("Invite code is required");
    }

    const courseRes = await this.db.query(
      `SELECT id, name, description, course_code, academic_year, section_code, semester, lecturer_id, is_active AS active, is_active, invite_code, (invite_code_active AND invite_expires_at > clock_timestamp()) IS TRUE AS invite_code_active, created_at, updated_at
       FROM courses
       WHERE invite_code = $1`,
      [trimmed],
    );

    if (courseRes.rows.length === 0) {
      throw new NotFoundException("Invalid invite code");
    }

    const course = courseRes.rows[0];

    if (course.is_active === false) {
      throw new ConflictException("Course is archived");
    }

    if (course.invite_code_active === false) {
      throw new GoneException("Invite code has expired or is disabled");
    }

    const enrollmentId = randomUUID();
    let insertRes;
    try {
      insertRes = await this.db.query(
        `INSERT INTO course_enrollments (id, course_id, student_id, enrolled_at)
         SELECT $1, id, $3, NOW() FROM courses
         WHERE id = $2 AND invite_code = $4 AND is_active AND invite_code_active
           AND invite_expires_at > clock_timestamp()
         FOR UPDATE
         ON CONFLICT (course_id, student_id) DO NOTHING
         RETURNING id`,
        [enrollmentId, course.id, studentId, trimmed],
      );
    } catch (err: any) {
      if (err?.code === "23505") {
        throw new ConflictException("Already enrolled in this course");
      }
      throw err;
    }

    if (!insertRes || insertRes.rows.length === 0) {
      throw new ConflictException("Already enrolled in this course");
    }

    this.logger.log(`Student ${studentId} enrolled in course ${course.id}`);
    return {
      id: course.id,
      name: course.name,
      description: course.description,
      course_code: course.course_code,
      academic_year: course.academic_year,
      section_code: course.section_code,
      semester: course.semester,
      active: course.active,
      is_active: course.is_active,
      created_at: course.created_at,
      updated_at: course.updated_at,
    };
  }

  async removeStudent(courseId: string, studentId: string, user: { id: string; role: string }) {
    if (user.role !== "LECTURER" || !user.id) throw new ForbiddenException("Access denied");
    const removed = await this.db.query(
      `DELETE FROM course_enrollments ce USING courses c
        WHERE ce.course_id = c.id AND c.id = $1 AND ce.student_id = $2
          AND c.lecturer_id = $3 AND c.is_active = TRUE
        RETURNING ce.student_id`,
      [courseId, studentId, user.id],
    );
    if (!removed.rows.length) throw new NotFoundException("Active course enrollment not found");
    return { studentId };
  }

  async getCourseStudents(courseId: string, user?: { id?: string; role?: string }) {
    const role = user?.role;
    const userId = user?.id;
    if (role !== "LECTURER" && role !== "ADMIN") {
      throw new ForbiddenException("Access denied");
    }
    if (role === "LECTURER" && !userId) {
      throw new ForbiddenException("Access denied");
    }

    const courseRes = await this.db.query(
      "SELECT id, lecturer_id FROM courses WHERE id = $1",
      [courseId],
    );
    if (courseRes.rows.length === 0) {
      throw new NotFoundException(`Course ${courseId} not found`);
    }
    if (role === "LECTURER" && courseRes.rows[0].lecturer_id !== userId) {
      throw new ForbiddenException("You can only view enrolled students for your own courses");
    }

    const res = await this.db.query(
      `SELECT u.id AS student_id,
              u.full_name,
              COALESCE(u.legacy_demo_login, u.demo_login, u.email) AS email,
              u.student_code,
              u.department,
              ce.enrolled_at,
              (SELECT COUNT(*)::int
                 FROM (
                   SELECT DISTINCT ON (cs.case_group_id)
                          cs.id,
                          (EXISTS (
                             SELECT 1 FROM branching_attempts ba
                              WHERE ba.case_id = cs.id AND ba.student_id = u.id AND ba.is_completed = TRUE
                           )
                           OR EXISTS (
                             SELECT 1 FROM review_study_submissions rss
                              WHERE rss.case_id = cs.id AND rss.student_id = u.id
                           )) AS is_completed
                     FROM cases cs
                    WHERE cs.course_id = ce.course_id AND cs.status = 'PUBLISHED' AND cs.archived_at IS NULL
                    ORDER BY cs.case_group_id,
                             (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = u.id)
                              OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = u.id)) DESC,
                             cs.version DESC
                 ) rep
                WHERE rep.is_completed = TRUE) AS completed_cases_count,
              ((SELECT COUNT(*)::int
                  FROM branching_attempts ba
                  JOIN cases cs ON cs.id = ba.case_id
                 WHERE cs.course_id = ce.course_id AND ba.student_id = u.id)
               +
               (SELECT COUNT(*)::int
                  FROM review_study_submissions rss
                  JOIN cases cs ON cs.id = rss.case_id
                 WHERE cs.course_id = ce.course_id AND rss.student_id = u.id)) AS total_attempts_count
         FROM course_enrollments ce
         JOIN users u ON u.id = ce.student_id
        WHERE ce.course_id = $1
        ORDER BY ce.enrolled_at DESC`,
      [courseId],
    );

    return res.rows.map((r: any) => ({
      studentId: r.student_id,
      fullName: r.full_name,
      email: r.email,
      studentCode: r.student_code ?? null,
      department: r.department ?? null,
      enrolledAt: r.enrolled_at,
      completedCasesCount: Number(r.completed_cases_count ?? 0),
      totalAttemptsCount: Number(r.total_attempts_count ?? 0),
    }));
  }

  async getStudentEnrolledCourses(studentId: string) {
    const result = await this.db.query(
      `SELECT c.id, c.name, c.description, c.course_code, c.academic_year, c.section_code, c.semester, c.lecturer_id, c.is_active AS active, c.is_active, c.created_at, c.updated_at, ce.enrolled_at,
              (SELECT u.full_name FROM users u WHERE u.id = c.lecturer_id) AS lecturer_name,
              (SELECT COUNT(*)::int
                 FROM (
                   SELECT DISTINCT ON (cs.case_group_id) cs.id
                     FROM cases cs
                    WHERE cs.course_id = c.id AND cs.status = 'PUBLISHED' AND cs.archived_at IS NULL
                    ORDER BY cs.case_group_id,
                             (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = $1)
                              OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = $1)) DESC,
                             cs.version DESC
                 ) rep_pub) AS published_cases_count,
              (SELECT COUNT(*)::int
                 FROM (
                   SELECT DISTINCT ON (cs.case_group_id)
                          cs.id,
                          (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = $1 AND ba.is_completed = TRUE)
                           OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = $1)) AS is_completed
                     FROM cases cs
                    WHERE cs.course_id = c.id AND cs.status = 'PUBLISHED' AND cs.archived_at IS NULL
                    ORDER BY cs.case_group_id,
                             (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = $1)
                              OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = $1)) DESC,
                             cs.version DESC
                 ) rep_done
                WHERE rep_done.is_completed = TRUE) AS completed_cases_count
       FROM course_enrollments ce
       JOIN courses c ON c.id = ce.course_id
       WHERE ce.student_id = $1 AND c.is_active = TRUE
       ORDER BY ce.enrolled_at DESC`,
      [studentId],
    );
    return result.rows;
  }

  async getStudentDashboard(studentId: string) {
    const enrolledCourses = await this.getStudentEnrolledCourses(studentId);

    const casesRes = await this.db.query(
      `SELECT sub.id, sub.title, sub.description, sub.learning_mode, sub.course_id, sub.status,
              sub.created_at, sub.updated_at, sub.course_name, sub.course_code,
              sub.due_at, sub.late_policy, sub.version, sub.case_group_id,
              sub.is_completed_by_student, sub.has_lecturer_feedback,
              sub.latest_completed_attempt_id, sub.latest_feedback_attempt_id, sub.review_submission_id
       FROM (
         SELECT DISTINCT ON (cs.case_group_id)
                cs.id, cs.title, cs.description, cs.learning_mode, cs.course_id, cs.status,
                cs.created_at, cs.updated_at, c.name AS course_name, c.course_code,
                cs.due_at, cs.late_policy, cs.version, cs.case_group_id,
                (EXISTS (
                   SELECT 1 FROM branching_attempts ba
                    WHERE ba.case_id = cs.id AND ba.student_id = $1 AND ba.is_completed = TRUE
                 )
                 OR EXISTS (
                   SELECT 1 FROM review_study_submissions rss
                    WHERE rss.case_id = cs.id AND rss.student_id = $1
                 )) AS is_completed_by_student,
                (EXISTS (
                   SELECT 1 FROM lecturer_feedback lf
                   JOIN branching_attempts ba ON ba.id = lf.branching_attempt_id
                    WHERE ba.case_id = cs.id AND ba.student_id = $1
                 )
                 OR EXISTS (
                   SELECT 1 FROM lecturer_feedback lf
                   JOIN review_study_submissions rss ON rss.id = lf.review_submission_id
                    WHERE rss.case_id = cs.id AND rss.student_id = $1
                 )) AS has_lecturer_feedback,
                (SELECT ba.id
                   FROM branching_attempts ba
                  WHERE ba.case_id = cs.id AND ba.student_id = $1 AND ba.is_completed = TRUE
                  ORDER BY ba.attempt_number DESC, ba.completed_at DESC NULLS LAST
                  LIMIT 1) AS latest_completed_attempt_id,
                (SELECT ba.id
                   FROM lecturer_feedback lf
                   JOIN branching_attempts ba ON ba.id = lf.branching_attempt_id
                  WHERE ba.case_id = cs.id AND ba.student_id = $1 AND ba.is_completed = TRUE
                  ORDER BY lf.created_at DESC, ba.attempt_number DESC
                  LIMIT 1) AS latest_feedback_attempt_id,
                (SELECT rss.id
                   FROM review_study_submissions rss
                  WHERE rss.case_id = cs.id AND rss.student_id = $1
                  ORDER BY rss.submitted_at DESC
                  LIMIT 1) AS review_submission_id
           FROM cases cs
           JOIN course_enrollments ce ON ce.course_id = cs.course_id
           JOIN courses c ON c.id = cs.course_id
          WHERE ce.student_id = $1 AND cs.status = 'PUBLISHED' AND cs.archived_at IS NULL AND c.is_active = TRUE
          ORDER BY cs.case_group_id,
                   (EXISTS (SELECT 1 FROM branching_attempts ba WHERE ba.case_id = cs.id AND ba.student_id = $1)
                    OR EXISTS (SELECT 1 FROM review_study_submissions rss WHERE rss.case_id = cs.id AND rss.student_id = $1)) DESC,
                   cs.version DESC
       ) sub
       ORDER BY sub.created_at DESC`,
      [studentId],
    );

    const attemptsRes = await this.db.query(
      `SELECT active.id, active.case_id, active.attempt_number, active.current_node_id,
              active.is_completed, active.started_at, active.completed_at,
              active.case_title, active.course_name,
              active.course_id, active.course_code, active.version, active.due_at, active.case_group_id
         FROM (
           SELECT DISTINCT ON (cs.case_group_id)
                  ba.id, ba.case_id, ba.attempt_number, ba.current_node_id,
                  ba.is_completed, ba.started_at, ba.completed_at,
                  cs.title AS case_title, c.name AS course_name,
                  cs.course_id, c.course_code, cs.version, cs.due_at, cs.case_group_id
             FROM branching_attempts ba
             JOIN cases cs ON cs.id = ba.case_id
             JOIN courses c ON c.id = cs.course_id
            WHERE ba.student_id = $1 AND ba.is_completed = FALSE AND cs.status = 'PUBLISHED' AND c.is_active = TRUE
            ORDER BY cs.case_group_id, cs.version DESC, ba.started_at DESC
         ) active
        ORDER BY active.started_at DESC`,
      [studentId],
    );

    return {
      enrolledCourses,
      recentCases: casesRes.rows,
      activeCases: attemptsRes.rows,
      stats: {
        totalEnrolled: enrolledCourses.length,
        totalActiveCases: attemptsRes.rows.length,
        totalPublishedCases: casesRes.rows.length,
      },
    };
  }
}
