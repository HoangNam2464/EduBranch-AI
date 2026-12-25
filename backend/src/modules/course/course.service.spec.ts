import { Test, TestingModule } from "@nestjs/testing";
import { CourseService } from "./course.service";
import { DatabaseService } from "../../common/database/database.service";
import {
  ForbiddenException,
  NotFoundException,
  ConflictException,
  GoneException,
  BadRequestException,
} from "@nestjs/common";
import { CreateCourseDto } from "./dto/create-course.dto";
import { UpdateCourseDto } from "./dto/update-course.dto";

describe("CourseService (EBA-107 / BE-003)", () => {
  let service: CourseService;

  const mockDbService = {
    query: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourseService,
        { provide: DatabaseService, useValue: mockDbService },
      ],
    }).compile();

    service = module.get<CourseService>(CourseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("createCourse (AC 1 & AC 2: no fallback mocks)", () => {
    it("reports a section conflict without masking unrelated database errors", async () => {
      const dto = { name: "Law", courseCode: "LAW", sectionCode: "A", semester: 1, academicYear: 2026 };
      mockDbService.query.mockRejectedValueOnce({ code: "23505", constraint: "courses_active_offering_uq" });
      await expect(service.createCourse("owner", dto)).rejects.toMatchObject({
        response: { statusCode: 409, code: "COURSE_OFFERING_EXISTS" },
      });
      const unrelated = { code: "23505", constraint: "courses_pkey" };
      mockDbService.query.mockRejectedValueOnce(unrelated);
      await expect(service.createCourse("owner", dto)).rejects.toBe(unrelated);
    });

    it("should insert course with lecturer_id and return created record", async () => {
      const dto: CreateCourseDto = {
        name: "Corporate Law in Practice",
        description: "Experiential case study course",
        courseCode: "LAW-301",
      };

      const mockCourse = {
        id: "course-uuid-1",
        name: dto.name,
        description: dto.description,
        course_code: dto.courseCode,
        lecturer_id: "lecturer-uuid-1",
        active: true,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockDbService.query.mockResolvedValueOnce({ rows: [mockCourse] });

      const result = await service.createCourse("lecturer-uuid-1", dto);

      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO courses"),
        [
          expect.any(String),
          "Corporate Law in Practice",
          "Experiential case study course",
          "LAW-301",
          "lecturer-uuid-1",
          null,
          null,
          null,
        ],
      );
      expect(result).toEqual(mockCourse);
    });

    it("should handle optional description as null and reject blank courseCode (Spec 022 B1)", async () => {
      const dto: CreateCourseDto = {
        name: "Basic Economics",
        courseCode: "  ECN-101  ",
      };

      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: "course-uuid-2",
            name: "Basic Economics",
            description: null,
            course_code: "ECN-101",
            lecturer_id: "lecturer-uuid-1",
            active: true,
            is_active: true,
          },
        ],
      });

      await service.createCourse("lecturer-uuid-1", dto);

      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO courses"),
        [expect.any(String), "Basic Economics", null, "ECN-101", "lecturer-uuid-1", null, null, null],
      );

      await expect(
        service.createCourse("lecturer-uuid-1", { name: "Basic Economics", courseCode: "   " }),
      ).rejects.toThrow(new BadRequestException("Course code is required"));
    });
  });

  describe("getCoursesByLecturer (AC 3: only courses owned by lecturer)", () => {
    it("should query only courses where lecturer_id matches authenticated lecturer", async () => {
      const mockCourses = [
        {
          id: "c-1",
          name: "Course 1",
          lecturer_id: "lecturer-1",
          active: true,
        },
        {
          id: "c-2",
          name: "Course 2",
          lecturer_id: "lecturer-1",
          active: true,
        },
      ];

      mockDbService.query.mockResolvedValueOnce({ rows: mockCourses });

      const result = await service.getCoursesByLecturer("lecturer-1");

      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("WHERE lecturer_id = $1 AND is_active = TRUE"),
        ["lecturer-1"],
      );
      expect(result).toEqual(mockCourses);
      expect(result).toHaveLength(2);
    });

    it("should return empty array when lecturer has created no courses", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      const result = await service.getCoursesByLecturer("lecturer-new");

      expect(result).toEqual([]);
    });

    it("should include archived courses and preserve legacy null course_code when includeArchived=true (Spec 022 B1/B6)", async () => {
      const mockCourses = [
        { id: "c-active", name: "Active Course", course_code: "MKT-201", lecturer_id: "lecturer-1", is_active: true, active: true },
        { id: "c-legacy-arch", name: "Legacy Course Without Code", course_code: null, lecturer_id: "lecturer-1", is_active: false, active: false },
      ];
      mockDbService.query.mockResolvedValueOnce({ rows: mockCourses });

      const result = await service.getCoursesByLecturer("lecturer-1", true);

      const [sql, params] = mockDbService.query.mock.calls[0] as [string, unknown[]];
      expect(sql).toContain("WHERE lecturer_id = $1");
      expect(sql).not.toContain("is_active = TRUE");
      expect(params).toEqual(["lecturer-1"]);
      expect(result[1].course_code).toBeNull();
    });
  });

  describe("getCourseById", () => {
    it("should return course when course ID exists", async () => {
      const mockCourse = {
        id: "c-100",
        name: "Medical Ethics Case Studies",
        lecturer_id: "lecturer-1",
        active: true,
      };

      mockDbService.query.mockResolvedValueOnce({ rows: [mockCourse] });

      const result = await service.getCourseById("c-100");

      expect(result).toEqual(mockCourse);
      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("WHERE id = $1"),
        ["c-100"],
      );
    });

    it("should throw NotFoundException when course ID does not exist", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      await expect(service.getCourseById("c-999")).rejects.toThrow(
        new NotFoundException("Course c-999 not found"),
      );
    });
  });

  describe("updateCourse (AC 1 & AC 3: Ownership Gate enforcement)", () => {
    it("should allow course owner (lecturer) to update course details", async () => {
      const existingCourse = {
        id: "c-1",
        name: "Original Name",
        description: "Old Desc",
        course_code: "CS-101",
        lecturer_id: "lecturer-owner",
      };

      const updatedCourse = {
        ...existingCourse,
        name: "Updated Name",
      };

      mockDbService.query
        .mockResolvedValueOnce({ rows: [existingCourse] })
        .mockResolvedValueOnce({ rows: [updatedCourse] });

      const dto: UpdateCourseDto = { name: "Updated Name", courseCode: "CS-101" };
      const result = await service.updateCourse("c-1", "lecturer-owner", dto);

      expect(result).toEqual(updatedCourse);
      expect(mockDbService.query).toHaveBeenCalledTimes(2);
    });

    it("should throw ForbiddenException when a different lecturer attempts to update the course", async () => {
      const existingCourse = {
        id: "c-1",
        name: "Original Name",
        lecturer_id: "lecturer-owner-A",
      };

      mockDbService.query.mockResolvedValueOnce({ rows: [existingCourse] });

      const dto: UpdateCourseDto = { name: "Hacked Name", courseCode: "CS-101" };

      await expect(
        service.updateCourse("c-1", "lecturer-intruder-B", dto),
      ).rejects.toThrow(new ForbiddenException("You can only edit your own courses"));

      expect(mockDbService.query).not.toHaveBeenCalledWith(
        expect.stringContaining("UPDATE courses"),
        expect.anything(),
      );
    });

    it("should throw 409 ConflictException (COURSE_ARCHIVED_READ_ONLY) when editing an archived course (Spec 022 B2/B5)", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: "c-archived",
            name: "Archived Course",
            course_code: "ARC-101",
            lecturer_id: "lecturer-owner",
            is_active: false,
            active: false,
          },
        ],
      });

      await expect(
        service.updateCourse("c-archived", "lecturer-owner", {
          name: "Attempted Edit",
          courseCode: "ARC-101",
        }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          statusCode: 409,
          code: "COURSE_ARCHIVED_READ_ONLY",
        }),
      });
      expect(mockDbService.query).toHaveBeenCalledTimes(1);
    });

    it("should reject blank courseCode on updateCourse and return unchanged course when raw empty object is passed internally", async () => {
      const existingCourse = {
        id: "c-1",
        name: "Original Name",
        lecturer_id: "lecturer-owner",
        is_active: true,
      };

      mockDbService.query.mockResolvedValueOnce({ rows: [existingCourse] });
      await expect(
        service.updateCourse("c-1", "lecturer-owner", { courseCode: "   " }),
      ).rejects.toThrow(new BadRequestException("Course code is required"));

      mockDbService.query.mockResolvedValueOnce({ rows: [existingCourse] });
      const result = await service.updateCourse("c-1", "lecturer-owner", {} as UpdateCourseDto);
      expect(result).toEqual(existingCourse);
    });
  });

  describe("archiveCourse (C1-B soft archive, OPD-014: ownership gate, data kept)", () => {
    it("sets is_active = FALSE for the owner and touches no child table", async () => {
      const existingCourse = { id: "c-1", name: "Course", lecturer_id: "lecturer-owner", is_active: true };
      const archived = { ...existingCourse, is_active: false, active: false };

      mockDbService.query
        .mockResolvedValueOnce({ rows: [existingCourse] })
        .mockResolvedValueOnce({ rows: [archived] });

      const result = await service.archiveCourse("c-1", "lecturer-owner");

      expect(mockDbService.query).toHaveBeenCalledTimes(2);
      const [sql, params] = mockDbService.query.mock.calls[1];
      expect(sql).toContain("UPDATE courses SET is_active = FALSE, updated_at = NOW() WHERE id = $1");
      expect(params).toEqual(["c-1"]);
      for (const [q] of mockDbService.query.mock.calls) {
        expect(q).not.toMatch(/DELETE|teaching_materials|document_chunks|cases/i);
      }
      expect(result).toEqual(archived);
    });

    it("returns an already archived course without a second UPDATE", async () => {
      const archived = { id: "c-1", lecturer_id: "lecturer-owner", is_active: false };
      mockDbService.query.mockResolvedValueOnce({ rows: [archived] });

      const result = await service.archiveCourse("c-1", "lecturer-owner");

      expect(result).toEqual(archived);
      expect(mockDbService.query).toHaveBeenCalledTimes(1);
    });

    it("throws ForbiddenException for another lecturer and never updates", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-1", lecturer_id: "lecturer-owner-A", is_active: true }],
      });

      await expect(service.archiveCourse("c-1", "lecturer-attacker-B")).rejects.toThrow(
        new ForbiddenException("You can only archive your own courses"),
      );
      expect(mockDbService.query).toHaveBeenCalledTimes(1);
    });

    it("throws NotFoundException for an unknown course", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      await expect(service.archiveCourse("missing", "lecturer-owner")).rejects.toThrow(NotFoundException);
    });

    it("has no hard-delete method any more (C1-B: archive replaces delete)", () => {
      expect((service as unknown as Record<string, unknown>).deleteCourse).toBeUndefined();
    });
  });

  describe("restoreCourse (Spec 022 OPT-D B6: owner lecturer restores archived course)", () => {
    it("sets is_active = TRUE for the owner lecturer", async () => {
      const archivedCourse = { id: "c-1", name: "Course", lecturer_id: "lecturer-owner", is_active: false };
      const restoredCourse = { ...archivedCourse, is_active: true, active: true };

      mockDbService.query
        .mockResolvedValueOnce({ rows: [archivedCourse] })
        .mockResolvedValueOnce({ rows: [restoredCourse] });

      const result = await service.restoreCourse("c-1", "lecturer-owner");

      expect(mockDbService.query).toHaveBeenCalledTimes(2);
      const [sql, params] = mockDbService.query.mock.calls[1];
      expect(sql).toContain("UPDATE courses SET is_active = TRUE, updated_at = NOW() WHERE id = $1");
      expect(params).toEqual(["c-1"]);
      expect(result).toEqual(restoredCourse);
    });

    it("returns an already active course idempotently without a second UPDATE", async () => {
      const activeCourse = { id: "c-1", lecturer_id: "lecturer-owner", is_active: true, active: true };
      mockDbService.query.mockResolvedValueOnce({ rows: [activeCourse] });

      const result = await service.restoreCourse("c-1", "lecturer-owner");

      expect(result).toEqual(activeCourse);
      expect(mockDbService.query).toHaveBeenCalledTimes(1);
    });

    it("throws ForbiddenException for non-owner lecturer and NotFoundException when missing", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-1", lecturer_id: "lecturer-owner-A", is_active: false }],
      });
      await expect(service.restoreCourse("c-1", "lecturer-intruder-B")).rejects.toThrow(
        new ForbiddenException("You can only restore your own courses"),
      );

      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.restoreCourse("c-missing", "lecturer-owner-A")).rejects.toThrow(NotFoundException);
    });
  });

  describe("Invite Code Management (BE-029)", () => {
    it("getInviteCode returns existing invite code", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-1", lecturer_id: "lecturer-1", invite_code: "EXISTING", invite_code_active: true }],
      });

      const result = await service.getInviteCode("c-1", "lecturer-1");
      expect(result).toEqual({ inviteCode: "EXISTING", isActive: true });
    });

    it("getInviteCode returns null without generating or writing when none exists (no side effect, Fix 8)", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-1", lecturer_id: "lecturer-1", invite_code: null, invite_code_active: true }],
      });

      const result = await service.getInviteCode("c-1", "lecturer-1");
      expect(result).toEqual({ inviteCode: null, isActive: false, expiresAt: null });
      expect(mockDbService.query).toHaveBeenCalledTimes(1);
      expect(mockDbService.query).not.toHaveBeenCalledWith(
        expect.stringContaining("UPDATE courses SET invite_code"),
        expect.anything(),
      );
    });

    it.each([1, 2, 24, 48, 72, undefined])("sets the invite lifetime to %s hours", async hours => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: "c-1", lecturer_id: "lecturer-1", is_active: true }],
        })
        .mockResolvedValueOnce({ rows: [{ invite_expires_at: new Date() }] });

      const result = await service.rotateInviteCode("c-1", "lecturer-1", hours);
      expect(result.inviteCode).toBeDefined();
      expect(result.isActive).toBe(true);
      expect(mockDbService.query).toHaveBeenLastCalledWith(
        expect.stringContaining("invite_expires_at"),
        [result.inviteCode, "c-1", hours ?? 2, "lecturer-1"],
      );
    });

    it.each([0, 1.5, 3, 23, 25, 73])("rejects unsupported duration %s", async hours => {
      await expect(service.rotateInviteCode("c-1", "lecturer-1", hours)).rejects.toThrow(BadRequestException);
      expect(mockDbService.query).not.toHaveBeenCalled();
    });

    it("rotateInviteCode retries on 23505 collision and succeeds (Fix 3)", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: "c-1", lecturer_id: "lecturer-1", is_active: true }],
        })
        .mockRejectedValueOnce({ code: "23505" })
        .mockResolvedValueOnce({ rows: [{ invite_expires_at: new Date() }] });

      const result = await service.rotateInviteCode("c-1", "lecturer-1");
      expect(result.inviteCode).toBeDefined();
      expect(result.isActive).toBe(true);
      expect(mockDbService.query).toHaveBeenCalledTimes(3);
    });

    it("rotateInviteCode throws ConflictException after retries on 23505 (Fix 3)", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: "c-1", lecturer_id: "lecturer-1", is_active: true }],
        })
        .mockRejectedValue({ code: "23505" });

      await expect(service.rotateInviteCode("c-1", "lecturer-1")).rejects.toThrow(ConflictException);
    });

    it("rotateInviteCode rejects archived course with ConflictException (409)", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-1", lecturer_id: "lecturer-1", is_active: false }],
      });

      await expect(service.rotateInviteCode("c-1", "lecturer-1")).rejects.toThrow(
        new ConflictException("Course is archived"),
      );
    });

    it("rotateInviteCode throws ForbiddenException for non-owner", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-1", lecturer_id: "lecturer-other", is_active: true }],
      });

      await expect(service.rotateInviteCode("c-1", "lecturer-attacker")).rejects.toThrow(
        ForbiddenException,
      );
    });

    it("disableInviteCode sets invite_code_active = FALSE", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: "c-1", lecturer_id: "lecturer-1", is_active: true }],
        })
        .mockResolvedValueOnce({ rows: [{ invite_code: "CODE", invite_code_active: false }] });

      const result = await service.disableInviteCode("c-1", "lecturer-1");
      expect(result).toEqual({ inviteCode: "CODE", isActive: false });
    });
  });

  describe("enrollStudentByInviteCode (BE-029)", () => {
    it("throws BadRequestException (400) if code is empty", async () => {
      await expect(service.enrollStudentByInviteCode("student-1", "   ")).rejects.toThrow(
        new BadRequestException("Invite code is required"),
      );
    });

    it("throws NotFoundException (404) if code not found", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      await expect(service.enrollStudentByInviteCode("student-1", "UNKNOWN1")).rejects.toThrow(
        new NotFoundException("Invalid invite code"),
      );
    });

    it("throws ConflictException (409) if course is archived", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-archived", is_active: false, invite_code: "CODE1234", invite_code_active: true }],
      });

      await expect(service.enrollStudentByInviteCode("student-1", "CODE1234")).rejects.toThrow(
        new ConflictException("Course is archived"),
      );
    });

    it("throws GoneException (410) if code is disabled/expired", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: "c-1", is_active: true, invite_code: "CODE1234", invite_code_active: false }],
      });

      await expect(service.enrollStudentByInviteCode("student-1", "CODE1234")).rejects.toThrow(
        new GoneException("Invite code has expired or is disabled"),
      );
    });

    it("throws ConflictException (409) on race condition when ON CONFLICT DO NOTHING returns no row (Fix 5)", async () => {
      const mockCourse = { id: "c-1", name: "Corporate Law", is_active: true, invite_code_active: true };
      mockDbService.query
        .mockResolvedValueOnce({ rows: [mockCourse] })
        .mockResolvedValueOnce({ rows: [] });

      await expect(service.enrollStudentByInviteCode("student-1", "CODE1234")).rejects.toThrow(
        new ConflictException("Already enrolled in this course"),
      );
    });

    it("throws ConflictException (409) if insert raises 23505 unique violation (Fix 5)", async () => {
      const mockCourse = { id: "c-1", name: "Corporate Law", is_active: true, invite_code_active: true };
      mockDbService.query
        .mockResolvedValueOnce({ rows: [mockCourse] })
        .mockRejectedValueOnce({ code: "23505" });

      await expect(service.enrollStudentByInviteCode("student-1", "CODE1234")).rejects.toThrow(
        new ConflictException("Already enrolled in this course"),
      );
    });

    it("inserts enrollment and returns safe course projection without invite code (Fix 2 & 9)", async () => {
      const mockCourse = {
        id: "c-1",
        name: "Corporate Law",
        description: "Desc",
        course_code: "LAW-301",
        lecturer_id: "lec-1",
        active: true,
        is_active: true,
        invite_code: "CODE1234",
        invite_code_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      };
      mockDbService.query
        .mockResolvedValueOnce({ rows: [mockCourse] })
        .mockResolvedValueOnce({ rows: [{ id: "enrollment-1" }] });

      const result = await service.enrollStudentByInviteCode("student-1", "code1234");

      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("WHERE invite_code = $1"),
        ["CODE1234"],
      );
      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("ON CONFLICT (course_id, student_id) DO NOTHING"),
        [expect.any(String), "c-1", "student-1", "CODE1234"],
      );

      expect((result as any).invite_code).toBeUndefined();
      expect((result as any).invite_code_active).toBeUndefined();
      expect(result.id).toBe("c-1");
      expect(result.name).toBe("Corporate Law");
    });
  });

  describe("getStudentEnrolledCourses & getStudentDashboard (BE-029)", () => {
    it("getStudentEnrolledCourses queries course_enrollments joined with courses", async () => {
      const mockCourses = [{ id: "c-1", name: "Corporate Law", enrolled_at: new Date() }];
      mockDbService.query.mockResolvedValueOnce({ rows: mockCourses });

      const result = await service.getStudentEnrolledCourses("student-1");
      expect(result).toEqual(mockCourses);
      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("WHERE ce.student_id = $1 AND c.is_active = TRUE"),
        ["student-1"],
      );
    });

    it("getStudentDashboard returns aggregated enrolled courses, recent cases, and stats (Fix 1: ba.student_id)", async () => {
      const mockCourses = [{ id: "c-1", name: "Corporate Law" }];
      const mockCases = [{ id: "cs-1", title: "Law Case", status: "PUBLISHED" }];
      const mockAttempts = [{ id: "ba-1", is_completed: false }];

      mockDbService.query
        .mockResolvedValueOnce({ rows: mockCourses })
        .mockResolvedValueOnce({ rows: mockCases })
        .mockResolvedValueOnce({ rows: mockAttempts });

      const result = await service.getStudentDashboard("student-1");
      expect(result.enrolledCourses).toEqual(mockCourses);
      expect(result.recentCases).toEqual(mockCases);
      expect(result.activeCases).toEqual(mockAttempts);
      expect(result.stats).toEqual({
        totalEnrolled: 1,
        totalActiveCases: 1,
        totalPublishedCases: 1,
      });

      const queryCalls = mockDbService.query.mock.calls;
      const attemptsCall = queryCalls.find(
        (call: any[]) =>
          typeof call[0] === "string" &&
          call[0].includes("FROM branching_attempts ba") &&
          call[0].includes("ba.is_completed = FALSE"),
      );
      expect(attemptsCall).toBeDefined();
      expect(attemptsCall[0]).toContain("DISTINCT ON (cs.case_group_id)");
      expect(attemptsCall[0]).toContain("ba.student_id = $1");
      expect(attemptsCall[0]).toContain("ba.is_completed = FALSE");
      expect(attemptsCall[0]).toContain("cs.status = 'PUBLISHED'");
      expect(attemptsCall[0]).toContain("c.is_active = TRUE");
      expect(attemptsCall[0]).toContain("cs.course_id");
      expect(attemptsCall[0]).toContain("c.course_code");
      expect(attemptsCall[0]).toContain("cs.version");
      expect(attemptsCall[0]).toContain("cs.due_at");
      expect(attemptsCall[0]).not.toContain("course_enrollments");
      expect(attemptsCall[0]).not.toContain("ba.user_id");

      const recentCasesSql = queryCalls[1][0] as string;
      expect(recentCasesSql).toContain("is_completed_by_student");
      expect(recentCasesSql).toContain("has_lecturer_feedback");
      expect(recentCasesSql).toContain("latest_completed_attempt_id");
      expect(recentCasesSql).toContain("latest_feedback_attempt_id");
      expect(recentCasesSql).toContain("review_submission_id");

      const enrolledSql = queryCalls[0][0] as string;
      expect(enrolledSql).toContain("DISTINCT ON (cs.case_group_id)");
      expect(enrolledSql).toContain("WHERE rep_done.is_completed = TRUE");
    });

    it("includes student's own in-progress direct-link PUBLISHED attempt without widening enrolledCourses or recentCases (BE-A01, Q19-1 -> B)", async () => {
      const directAttempt = {
        id: "att-direct-1",
        case_id: "case-direct-pub",
        attempt_number: 1,
        current_node_id: "node-1",
        is_completed: false,
        started_at: new Date(),
        completed_at: null,
        case_title: "Direct Link Published Case",
        course_name: "Unenrolled Course",
      };

      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [directAttempt] });

      const result = await service.getStudentDashboard("student-direct");
      expect(result.enrolledCourses).toEqual([]);
      expect(result.recentCases).toEqual([]);
      expect(result.activeCases).toEqual([directAttempt]);
      expect(result.stats).toEqual({
        totalEnrolled: 0,
        totalActiveCases: 1,
        totalPublishedCases: 0,
      });
    });

    it("getStudentDashboard enforces per-case_group_id version routing on recentCases (Spec 023 D2/D4)", async () => {
      const mockCourses = [{ id: "c-1", name: "Corporate Law" }];
      const mockCases = [
        { id: "cs-v1-participated", title: "Case A (v1)", status: "PUBLISHED" },
        { id: "cs-v2-latest", title: "Case B (v2)", status: "PUBLISHED" },
      ];

      mockDbService.query
        .mockResolvedValueOnce({ rows: mockCourses })
        .mockResolvedValueOnce({ rows: mockCases })
        .mockResolvedValueOnce({ rows: [] });

      const result = await service.getStudentDashboard("student-routing");
      expect(result.recentCases).toEqual(mockCases);
      expect(result.stats.totalPublishedCases).toBe(2);

      const recentCasesSql = mockDbService.query.mock.calls[1][0] as string;
      expect(recentCasesSql).toContain("DISTINCT ON (cs.case_group_id)");
      expect(recentCasesSql).toContain("cs.status = 'PUBLISHED'");
      expect(recentCasesSql).toContain("branching_attempts");
      expect(recentCasesSql).toContain("review_study_submissions");
      expect(recentCasesSql).toContain("cs.version DESC");
      expect(mockDbService.query.mock.calls[1][1]).toEqual(["student-routing"]);
    });
  });

  describe("getCourseForViewer (H3)", () => {
    it("rejects missing/unknown role with 403", async () => {
      await expect(service.getCourseForViewer("c-1", { id: "u-1", role: "GUEST" })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it("returns 404 for unknown course across roles", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.getCourseForViewer("missing", { id: "a-1", role: "ADMIN" })).rejects.toThrow(
        NotFoundException,
      );

      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });
      await expect(service.getCourseForViewer("missing", { id: "l-1", role: "LECTURER" })).rejects.toThrow(
        NotFoundException,
      );

      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });
      await expect(service.getCourseForViewer("missing", { id: "s-1", role: "STUDENT" })).rejects.toThrow(
        NotFoundException,
      );
    });

    it("allows ADMIN without owner filter and returns full row", async () => {
      const row = { id: "c-1", name: "C", lecturer_id: "l-1", active: true, is_active: true };
      mockDbService.query.mockResolvedValueOnce({ rows: [row] });

      const result = await service.getCourseForViewer("c-1", { id: "a-1", role: "ADMIN" });
      expect(result).toEqual(row);
      expect(mockDbService.query.mock.calls[0][0]).not.toContain("lecturer_id =");
      expect(mockDbService.query.mock.calls[0][1]).toEqual(["c-1"]);
    });

    it("allows owner LECTURER with SQL lecturer_id filter and forbids non-owner with 403", async () => {
      const row = { id: "c-1", name: "C", lecturer_id: "l-1", active: true, is_active: true };
      mockDbService.query.mockResolvedValueOnce({ rows: [row] });

      const result = await service.getCourseForViewer("c-1", { id: "l-1", role: "LECTURER" });
      expect(result).toEqual(row);
      expect(mockDbService.query.mock.calls[0][0]).toContain("lecturer_id = $2");
      expect(mockDbService.query.mock.calls[0][1]).toEqual(["c-1", "l-1"]);

      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: "c-1" }] });
      await expect(service.getCourseForViewer("c-1", { id: "l-2", role: "LECTURER" })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it("allows STUDENT course details only through enrollment with safe lecturer & case progress aggregates", async () => {
      const safeRow = {
        id: "c-1",
        name: "C",
        description: "Full description",
        course_code: "C1",
        lecturer_name: "TS. Nguyễn Văn An",
        enrolled_at: "2026-12-01T08:00:00.000Z",
        published_cases_count: 3,
        completed_cases_count: 1,
        active: true,
        is_active: true,
      };
      mockDbService.query.mockResolvedValueOnce({ rows: [safeRow] });

      const result = await service.getCourseForViewer("c-1", { id: "s-1", role: "STUDENT" });
      expect(result).toEqual(safeRow);
      const sql = mockDbService.query.mock.calls[0][0] as string;
      expect(sql).toContain("JOIN course_enrollments ce ON ce.course_id = c.id AND ce.student_id = $2");
      expect(sql).toContain("WHERE c.id = $1");
      expect(sql).toContain("AS lecturer_name");
      expect(sql).not.toMatch(/,\s*c\.lecturer_id\s*(?:,|FROM)/i);
      expect(sql).toContain("AS published_cases_count");
      expect(sql).toContain("AS completed_cases_count");
      expect(sql).not.toContain("SELECT *");
      expect(sql).not.toContain("invite_code");
      expect(sql).not.toContain("teaching_materials");
      expect(mockDbService.query.mock.calls[0][1]).toEqual(["c-1", "s-1"]);
    });

    it("denies course details to a non-enrolled STUDENT even when the course has a PUBLISHED case", async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: "c-1" }] });
      await expect(service.getCourseForViewer("c-1", { id: "s-2", role: "STUDENT" })).rejects.toThrow(
        ForbiddenException,
      );
      const sql = mockDbService.query.mock.calls[0][0] as string;
      expect(sql).toMatch(
        /FROM courses c\s+JOIN course_enrollments ce ON ce\.course_id = c\.id AND ce\.student_id = \$2\s+WHERE c\.id = \$1\s*$/,
      );
    });
  });

  it("removes only the enrollment in the lecturer's own active course", async () => {
    await expect(service.removeStudent("c", "s", { role: "STUDENT", id: "s" })).rejects.toThrow(ForbiddenException);
    expect(mockDbService.query).not.toHaveBeenCalled();
    const lecturer = { role: "LECTURER", id: "l" };
    mockDbService.query.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ student_id: "s" }] });
    await expect(service.removeStudent("c", "s", lecturer)).rejects.toThrow(NotFoundException);
    await expect(service.removeStudent("c", "s", lecturer)).resolves.toEqual({ studentId: "s" });
    expect(mockDbService.query).toHaveBeenCalledWith(
      expect.stringMatching(/DELETE FROM course_enrollments[\s\S]+c.lecturer_id = \$3 AND c.is_active/),
      ["c", "s", "l"],
    );
  });

  describe("getCourseStudents (PX-02 Lecturer Class Roster)", () => {
    it("enforces role and ownership gates (403 for STUDENT/non-owner, 404 when missing) and maps enrolled student metrics", async () => {
      await expect(service.getCourseStudents("c-1", { id: "s-1", role: "STUDENT" })).rejects.toThrow(
        ForbiddenException,
      );

      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.getCourseStudents("c-missing", { id: "l-1", role: "LECTURER" })).rejects.toThrow(
        NotFoundException,
      );

      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: "c-1", lecturer_id: "l-owner" }] });
      await expect(service.getCourseStudents("c-1", { id: "l-other", role: "LECTURER" })).rejects.toThrow(
        ForbiddenException,
      );

      const enrolledAt = new Date("2026-12-01T08:00:00.000Z");
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: "c-1", lecturer_id: "l-owner" }] })
        .mockResolvedValueOnce({
          rows: [
            {
              student_id: "stu-1",
              full_name: "Nguyen Van A",
              email: "vana@student.edu.vn",
              student_code: "SV2026001",
              department: "Business Administration",
              enrolled_at: enrolledAt,
              completed_cases_count: 2,
              total_attempts_count: 3,
            },
          ],
        });

      const roster = await service.getCourseStudents("c-1", { id: "l-owner", role: "LECTURER" });
      expect(roster).toEqual([
        {
          studentId: "stu-1",
          fullName: "Nguyen Van A",
          email: "vana@student.edu.vn",
          studentCode: "SV2026001",
          department: "Business Administration",
          enrolledAt,
          completedCasesCount: 2,
          totalAttemptsCount: 3,
        },
      ]);

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: "c-1", lecturer_id: "l-owner" }] })
        .mockResolvedValueOnce({ rows: [] });
      await expect(service.getCourseStudents("c-1", { id: "adm-1", role: "ADMIN" })).resolves.toEqual([]);
    });
  });
});
