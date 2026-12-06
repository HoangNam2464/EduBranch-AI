import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { DatabaseService } from "../../common/database/database.service";
import { ReviewStudyService } from "./review-study.service";

describe("ReviewStudyService", () => {
  let service: ReviewStudyService;

  const mockClient = {
    query: jest.fn(),
    release: jest.fn(),
  };

  const mockDbService = {
    query: jest.fn(),
    getClient: jest.fn().mockResolvedValue(mockClient),
  };

  beforeEach(async () => {
    mockClient.query.mockReset();
    mockClient.release.mockReset();
    mockDbService.query.mockReset();
    mockDbService.getClient.mockResolvedValue(mockClient);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewStudyService,
        { provide: DatabaseService, useValue: mockDbService },
      ],
    }).compile();

    service = module.get<ReviewStudyService>(ReviewStudyService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("submit (E1 / FR-01, FR-02, FR-04, FR-05, Spec 023 C6)", () => {
    const caseId = "11111111-1111-1111-1111-111111111111";
    const groupId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const studentId = "22222222-2222-2222-2222-222222222222";

    it("should successfully submit review study response with trimmed studentAnalysis", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] }) // Step 1: 0-lock lookup
        .mockResolvedValueOnce({
          rows: [{ id: caseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" }],
        }) // Step 2: ORDER BY id ASC FOR UPDATE across case_group_id
        .mockResolvedValueOnce({ rows: [] }) // Step 3: C6 cross-version submission check
        .mockResolvedValueOnce({
          rows: [
            {
              id: "sub-1",
              student_id: studentId,
              case_id: caseId,
              student_analysis: "Detailed analysis here",
              proposed_solution: "My solution approach",
              reasoning_text: "Rationale behind solution",
              submission_status: "SUBMITTED",
              reflection_text: null,
              reflection_status: "NOT_STARTED",
              reflection_submitted_at: null,
              submitted_at: new Date("2026-11-20T10:00:00Z"),
              updated_at: new Date("2026-11-20T10:00:00Z"),
            },
          ],
        })
        .mockResolvedValueOnce({}); // COMMIT

      const result = await service.submit(caseId, studentId, {
        studentAnalysis: "  Detailed analysis here  ",
        proposedSolution: "My solution approach",
        reasoningText: "Rationale behind solution",
      });

      expect(result).toBeDefined();
      expect(result.id).toBe("sub-1");
      expect(result.studentAnalysis).toBe("Detailed analysis here");
      expect(result.submissionStatus).toBe("SUBMITTED");
      expect(result.reflectionStatus).toBe("NOT_STARTED");
      expect(result.reflectionSubmittedAt).toBeNull();
      expect(result.submittedAt).toBe("2026-11-20T10:00:00.000Z");

      expect(mockClient.query).toHaveBeenCalledWith("BEGIN");
      expect(mockClient.query.mock.calls[1][0]).not.toContain("FOR UPDATE");
      expect(mockClient.query).toHaveBeenCalledWith(
        expect.stringContaining("WHERE case_group_id = $1"),
        [groupId],
      );
      expect(mockClient.query.mock.calls[2][0]).toContain("ORDER BY id ASC");
      expect(mockClient.query.mock.calls[2][0]).toContain("FOR UPDATE");
      expect(mockClient.query).toHaveBeenCalledWith("COMMIT");
      expect(mockClient.release).toHaveBeenCalled();

      // Verify parameters sent to DB query (check studentAnalysis was trimmed)
      const insertCallArgs = mockClient.query.mock.calls[4][1];
      expect(insertCallArgs[3]).toBe("Detailed analysis here");
    });

    it("should store studentAnalysis as NULL when empty or whitespace only", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [{ id: caseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "sub-2",
              student_id: studentId,
              case_id: caseId,
              student_analysis: null,
              proposed_solution: "My solution approach",
              reasoning_text: "Rationale behind solution",
              submission_status: "SUBMITTED",
              reflection_text: null,
              reflection_status: "NOT_STARTED",
              reflection_submitted_at: null,
              submitted_at: new Date(),
              updated_at: new Date(),
            },
          ],
        })
        .mockResolvedValueOnce({}); // COMMIT

      await service.submit(caseId, studentId, {
        studentAnalysis: "    ",
        proposedSolution: "My solution approach",
        reasoningText: "Rationale behind solution",
      });

      const insertCallArgs = mockClient.query.mock.calls[4][1];
      expect(insertCallArgs[3]).toBeNull();
    });

    it("should reject second submission in the same case_group_id with 409 ALREADY_SUBMITTED_IN_CASE_GROUP (Spec 023 C6)", async () => {
      const v1CaseId = "11111111-1111-4111-8111-111111111101";
      const v2CaseId = "11111111-1111-4111-8111-111111111102";

      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: v2CaseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [
            { id: v1CaseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" },
            { id: v2CaseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" },
          ],
        })
        .mockResolvedValueOnce({
          rows: [{ id: "sub-v1-existing", case_id: v1CaseId }],
        })
        .mockResolvedValueOnce({}); // ROLLBACK

      try {
        await service.submit(v2CaseId, studentId, {
          proposedSolution: "Second attempt on v2",
          reasoningText: "Trying to submit again",
        });
        fail("Expected ConflictException");
      } catch (err: any) {
        expect(err).toBeInstanceOf(ConflictException);
        expect(err.getResponse()).toMatchObject({
          statusCode: 409,
          code: "ALREADY_SUBMITTED_IN_CASE_GROUP",
          existingCaseId: v1CaseId,
          existingSubmissionId: "sub-v1-existing",
        });
      }
      expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
      expect(mockClient.query).not.toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO review_study_submissions"),
        expect.anything(),
      );
      expect(mockClient.release).toHaveBeenCalled();
    });

    it("should throw NotFoundException if case does not exist or is not PUBLISHED (R-INV01)", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // 0-lock lookup empty
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(
        service.submit(caseId, studentId, {
          proposedSolution: "My solution",
          reasoningText: "My rationale",
        }),
      ).rejects.toThrow(NotFoundException);
      expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
      expect(mockClient.release).toHaveBeenCalled();

      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({ rows: [{ id: caseId, status: "DRAFT", learning_mode: "REVIEW_STUDY" }] })
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(
        service.submit(caseId, studentId, {
          proposedSolution: "My solution",
          reasoningText: "My rationale",
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it("should throw BadRequestException if case learning_mode is not REVIEW_STUDY", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [{ id: caseId, status: "PUBLISHED", learning_mode: "BRANCHING_STUDY" }],
        })
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(
        service.submit(caseId, studentId, {
          proposedSolution: "My solution",
          reasoningText: "My rationale",
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    });

    it("should throw ConflictException on 23505 unique constraint violation (FR-02)", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [{ id: caseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockRejectedValueOnce({ code: "23505" })
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(
        service.submit(caseId, studentId, {
          proposedSolution: "My solution",
          reasoningText: "My rationale",
        }),
      ).rejects.toThrow(ConflictException);
      expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    });

    it("should throw BadRequestException on 23514 check constraint error", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [{ id: caseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockRejectedValueOnce({ code: "23514" })
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(
        service.submit(caseId, studentId, {
          proposedSolution: "My solution",
          reasoningText: "My rationale",
        }),
      ).rejects.toThrow(BadRequestException);
      expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    });

    it("should rethrow unexpected DB errors", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [{ id: caseId, status: "PUBLISHED", learning_mode: "REVIEW_STUDY" }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockRejectedValueOnce(new Error("DB connection lost"))
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(
        service.submit(caseId, studentId, {
          proposedSolution: "My solution",
          reasoningText: "My rationale",
        }),
      ).rejects.toThrow("DB connection lost");
      expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    });
  });

  describe("getMine (E2 / FR-06)", () => {
    const caseId = "11111111-1111-1111-1111-111111111111";
    const studentId = "22222222-2222-2222-2222-222222222222";

    it("should throw NotFoundException if case is not PUBLISHED", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      await expect(service.getMine(caseId, studentId)).rejects.toThrow(NotFoundException);
    });

    it("should throw NotFoundException with SUBMISSION_NOT_FOUND when student has no submission", async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: caseId }] })
        .mockResolvedValueOnce({ rows: [] });

      try {
        await service.getMine(caseId, studentId);
        fail("Expected NotFoundException");
      } catch (err: any) {
        expect(err).toBeInstanceOf(NotFoundException);
        expect(err.getResponse()).toMatchObject({
          error: "SUBMISSION_NOT_FOUND",
        });
      }
    });

    it("should return mapped DTO when submission exists", async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: caseId }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "sub-1",
              student_id: studentId,
              case_id: caseId,
              student_analysis: "Analysis",
              proposed_solution: "Solution",
              reasoning_text: "Reasoning",
              submission_status: "SUBMITTED",
              reflection_text: null,
              reflection_status: "NOT_STARTED",
              reflection_submitted_at: null,
              submitted_at: new Date("2026-11-20T10:00:00Z"),
              updated_at: new Date("2026-11-20T10:00:00Z"),
            },
          ],
        });

      const res = await service.getMine(caseId, studentId);
      expect(res.id).toBe("sub-1");
      expect(res.studentId).toBe(studentId);
      expect(res.submissionStatus).toBe("SUBMITTED");
    });
  });

  describe("getById (E3 / FR-06)", () => {
    const subId = "33333333-3333-3333-3333-333333333333";
    const studentId = "22222222-2222-2222-2222-222222222222";
    const lecturerId = "44444444-4444-4444-4444-444444444444";

    it("should reject users with roles other than STUDENT or LECTURER (R-ROLE)", async () => {
      await expect(
        service.getById(subId, { id: "admin-1", role: "ADMIN" }),
      ).rejects.toThrow(ForbiddenException);
    });

    it("should throw NotFoundException if submission does not exist", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      await expect(
        service.getById(subId, { id: studentId, role: "STUDENT" }),
      ).rejects.toThrow(NotFoundException);
    });

    it("should throw NotFoundException for STUDENT if case is not PUBLISHED (R-INV01)", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: subId,
            student_id: studentId,
            case_id: "c-1",
            case_status: "DRAFT",
            lecturer_id: lecturerId,
          },
        ],
      });

      await expect(
        service.getById(subId, { id: studentId, role: "STUDENT" }),
      ).rejects.toThrow(NotFoundException);
    });

    it("should throw ForbiddenException if STUDENT is not the author", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: subId,
            student_id: "other-student",
            case_id: "c-1",
            case_status: "PUBLISHED",
            lecturer_id: lecturerId,
          },
        ],
      });

      await expect(
        service.getById(subId, { id: studentId, role: "STUDENT" }),
      ).rejects.toThrow(ForbiddenException);
    });

    it("should return submission for author STUDENT", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: subId,
            student_id: studentId,
            case_id: "c-1",
            case_status: "PUBLISHED",
            lecturer_id: lecturerId,
            student_analysis: null,
            proposed_solution: "Solution",
            reasoning_text: "Reasoning",
            submission_status: "SUBMITTED",
            reflection_text: null,
            reflection_status: "NOT_STARTED",
            reflection_submitted_at: null,
            submitted_at: new Date(),
            updated_at: new Date(),
          },
        ],
      });

      const res = await service.getById(subId, { id: studentId, role: "STUDENT" });
      expect(res.id).toBe(subId);
      expect(res.studentId).toBe(studentId);
    });

    it("should throw ForbiddenException for LECTURER who does not own the course", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: subId,
            student_id: studentId,
            case_id: "c-1",
            case_status: "PUBLISHED",
            lecturer_id: "other-lecturer",
          },
        ],
      });

      await expect(
        service.getById(subId, { id: lecturerId, role: "LECTURER" }),
      ).rejects.toThrow(ForbiddenException);
    });

    it("should return submission for LECTURER course owner even if case is DRAFT", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: subId,
            student_id: studentId,
            case_id: "c-1",
            case_status: "DRAFT",
            lecturer_id: lecturerId,
            student_analysis: null,
            proposed_solution: "Solution",
            reasoning_text: "Reasoning",
            submission_status: "SUBMITTED",
            reflection_text: null,
            reflection_status: "NOT_STARTED",
            reflection_submitted_at: null,
            submitted_at: new Date(),
            updated_at: new Date(),
          },
        ],
      });

      const res = await service.getById(subId, { id: lecturerId, role: "LECTURER" });
      expect(res.id).toBe(subId);
    });
  });

  describe("submitReflection (E4 / FR-03, FR-07)", () => {
    const subId = "33333333-3333-3333-3333-333333333333";
    const studentId = "22222222-2222-2222-2222-222222222222";

    it("should successfully submit reflection when submission is in REVIEWED status", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: subId,
            student_id: studentId,
            case_id: "c-1",
            student_analysis: null,
            proposed_solution: "Solution",
            reasoning_text: "Reasoning",
            submission_status: "REFLECTED",
            reflection_text: "My retrospective reflection",
            reflection_status: "SUBMITTED",
            reflection_submitted_at: new Date("2026-11-20T12:00:00Z"),
            submitted_at: new Date("2026-11-20T10:00:00Z"),
            updated_at: new Date("2026-11-20T12:00:00Z"),
          },
        ],
      });

      const res = await service.submitReflection(subId, studentId, {
        reflectionText: "My retrospective reflection",
      });

      expect(res.submissionStatus).toBe("REFLECTED");
      expect(res.reflectionStatus).toBe("SUBMITTED");
      expect(res.reflectionText).toBe("My retrospective reflection");
      expect(res.reflectionSubmittedAt).toBe("2026-11-20T12:00:00.000Z");
    });

    describe("race conditions / failure inspection", () => {
      it("should throw NotFoundException if submission does not exist", async () => {
        mockDbService.query
          .mockResolvedValueOnce({ rows: [] }) // UPDATE returned 0 rows
          .mockResolvedValueOnce({ rows: [] }); // inspection lookup

        await expect(
          service.submitReflection(subId, studentId, {
            reflectionText: "My retrospective reflection",
          }),
        ).rejects.toThrow(NotFoundException);
      });

      it("should throw NotFoundException if case is not PUBLISHED", async () => {
        mockDbService.query
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            rows: [
              {
                id: subId,
                student_id: studentId,
                submission_status: "REVIEWED",
                case_status: "DRAFT",
              },
            ],
          });

        await expect(
          service.submitReflection(subId, studentId, {
            reflectionText: "My retrospective reflection",
          }),
        ).rejects.toThrow(NotFoundException);
      });

      it("should throw ForbiddenException if student is not author", async () => {
        mockDbService.query
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            rows: [
              {
                id: subId,
                student_id: "other-student",
                submission_status: "REVIEWED",
                case_status: "PUBLISHED",
              },
            ],
          });

        await expect(
          service.submitReflection(subId, studentId, {
            reflectionText: "My retrospective reflection",
          }),
        ).rejects.toThrow(ForbiddenException);
      });

      it("should throw ConflictException if submission is still in SUBMITTED status (not reviewed yet)", async () => {
        mockDbService.query
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            rows: [
              {
                id: subId,
                student_id: studentId,
                submission_status: "SUBMITTED",
                case_status: "PUBLISHED",
              },
            ],
          });

        await expect(
          service.submitReflection(subId, studentId, {
            reflectionText: "My retrospective reflection",
          }),
        ).rejects.toThrow(ConflictException);
      });

      it("should throw ConflictException if reflection was already submitted (status REFLECTED)", async () => {
        mockDbService.query
          .mockResolvedValueOnce({ rows: [] })
          .mockResolvedValueOnce({
            rows: [
              {
                id: subId,
                student_id: studentId,
                submission_status: "REFLECTED",
                case_status: "PUBLISHED",
              },
            ],
          });

        await expect(
          service.submitReflection(subId, studentId, {
            reflectionText: "My retrospective reflection",
          }),
        ).rejects.toThrow(ConflictException);
      });
    });
  });

  describe("getFeedback (E5 / FR-08)", () => {
    const subId = "33333333-3333-3333-3333-333333333333";
    const studentId = "22222222-2222-2222-2222-222222222222";

    it("should throw NotFoundException if submission does not exist", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      await expect(service.getFeedback(subId, studentId)).rejects.toThrow(NotFoundException);
    });

    it("should throw NotFoundException if case is not PUBLISHED", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: subId, student_id: studentId, case_status: "DRAFT" }],
      });

      await expect(service.getFeedback(subId, studentId)).rejects.toThrow(NotFoundException);
    });

    it("should throw ForbiddenException if student is not author", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: subId, student_id: "other-student", case_status: "PUBLISHED" }],
      });

      await expect(service.getFeedback(subId, studentId)).rejects.toThrow(ForbiddenException);
    });

    it("should return { feedback: null } when no feedback has been submitted", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: subId, student_id: studentId, case_status: "PUBLISHED" }],
        })
        .mockResolvedValueOnce({ rows: [] });

      const res = await service.getFeedback(subId, studentId);
      expect(res).toEqual({ feedback: null });
    });

    it("should return { feedback: LecturerFeedbackDto } when feedback exists", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: subId, student_id: studentId, case_status: "PUBLISHED" }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "fb-1",
              lecturer_id: "lec-1",
              lecturer_name: "PGS.TS Lê Thu Hà",
              branching_attempt_id: null,
              review_submission_id: subId,
              feedback_text: "Excellent legal analysis.",
              created_at: new Date("2026-11-20T11:00:00Z"),
              updated_at: new Date("2026-11-20T11:00:00Z"),
            },
          ],
        });

      const res = await service.getFeedback(subId, studentId);
      expect(res.feedback).toBeDefined();
      expect(res.feedback?.id).toBe("fb-1");
      expect(res.feedback?.lecturerName).toBe("PGS.TS Lê Thu Hà");
      expect(res.feedback?.feedbackText).toBe("Excellent legal analysis.");
      expect(res.feedback?.createdAt).toBe("2026-11-20T11:00:00.000Z");
    });
  });

  describe("Spec 025 (E4, E6): CLOSE_AFTER_DEADLINE & ALLOW_LATE_WITH_TAG on Review Study", () => {
    const caseId = "11111111-1111-1111-1111-111111111111";
    const groupId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const studentId = "22222222-2222-2222-2222-222222222222";

    it("rejects late Review Study submit with 403 DEADLINE_CLOSED when late_policy === CLOSE_AFTER_DEADLINE", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: caseId,
              status: "PUBLISHED",
              learning_mode: "REVIEW_STUDY",
              due_at: "2026-12-01T00:00:00.000Z",
              late_policy: "CLOSE_AFTER_DEADLINE",
              is_past_due: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // no existing submission
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(
        service.submit(caseId, studentId, {
          proposedSolution: "Detailed strategic proposal",
          reasoningText: "Grounded analytical reasoning",
        }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          statusCode: 403,
          code: "DEADLINE_CLOSED",
          dueAt: "2026-12-01T00:00:00.000Z",
        }),
      });
    });

    it("accepts late Review Study submit with isLate === true when late_policy === ALLOW_LATE_WITH_TAG", async () => {
      mockClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: caseId, case_group_id: groupId }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: caseId,
              status: "PUBLISHED",
              learning_mode: "REVIEW_STUDY",
              due_at: "2026-12-01T00:00:00.000Z",
              late_policy: "ALLOW_LATE_WITH_TAG",
              is_past_due: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "sub-late-1",
              student_id: studentId,
              case_id: caseId,
              student_analysis: null,
              proposed_solution: "Late proposed solution",
              reasoning_text: "Late analytical reasoning",
              submission_status: "SUBMITTED",
              is_late: true,
              reflection_text: null,
              reflection_status: "NOT_STARTED",
              reflection_submitted_at: null,
              submitted_at: new Date("2026-12-06T12:00:00Z"),
              updated_at: new Date("2026-12-06T12:00:00Z"),
            },
          ],
        })
        .mockResolvedValueOnce({}); // COMMIT

      const sub = await service.submit(caseId, studentId, {
        proposedSolution: "Late proposed solution",
        reasoningText: "Late analytical reasoning",
      });
      expect(sub.isLate).toBe(true);
      const insertArgs = mockClient.query.mock.calls[4][1];
      expect(insertArgs[6]).toBe(true);
    });
  });
});
