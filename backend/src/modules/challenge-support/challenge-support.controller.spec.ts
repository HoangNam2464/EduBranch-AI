import { Test, TestingModule } from "@nestjs/testing";
import { ForbiddenException } from "@nestjs/common";
import { ChallengeSupportController } from "./challenge-support.controller";
import { ChallengeSupportService } from "./challenge-support.service";

describe("ChallengeSupportController", () => {
  let controller: ChallengeSupportController;
  let mockService: any;

  beforeEach(async () => {
    mockService = {
      createOrGetSession: jest.fn(),
      sendReply: jest.fn(),
      getSession: jest.fn(),
      completeSession: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChallengeSupportController],
      providers: [
        {
          provide: ChallengeSupportService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<ChallengeSupportController>(
      ChallengeSupportController,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("createOrGetSession delegates to service for student", async () => {
    const mockSession = { id: "s1", currentRound: 1, isCompleted: false, messages: [] };
    mockService.createOrGetSession.mockResolvedValue(mockSession);

    const result = await controller.createOrGetSession(
      { reasoningId: "22222222-2222-2222-2222-222222222222" },
      { id: "student-1", role: "STUDENT" },
    );

    expect(result).toEqual({ status: "SUCCESS", data: mockSession });
    expect(mockService.createOrGetSession).toHaveBeenCalledWith(
      "student-1",
      { reasoningId: "22222222-2222-2222-2222-222222222222" },
      undefined,
    );
  });

  it("createOrGetSession throws ForbiddenException for non-students", async () => {
    await expect(
      controller.createOrGetSession(
        { reasoningId: "22222222-2222-2222-2222-222222222222" },
        { id: "lecturer-1", role: "LECTURER" },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it("sendReply delegates to service for student", async () => {
    const mockSession = { id: "s1", currentRound: 2, isCompleted: true, messages: [] };
    mockService.sendReply.mockResolvedValue(mockSession);

    const result = await controller.sendReply(
      "s1",
      { reply: "Student clarification" },
      { id: "student-1", role: "STUDENT" },
    );

    expect(result).toEqual({ status: "SUCCESS", data: mockSession });
    expect(mockService.sendReply).toHaveBeenCalledWith(
      "student-1",
      "s1",
      { reply: "Student clarification" },
      undefined,
    );
  });

  it("sendReply throws ForbiddenException for non-students", async () => {
    await expect(
      controller.sendReply(
        "s1",
        { reply: "Student clarification" },
        { id: "lecturer-1", role: "LECTURER" },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it("getSession returns session data", async () => {
    const mockSession = { id: "s1", currentRound: 1, isCompleted: false, messages: [] };
    mockService.getSession.mockResolvedValue(mockSession);

    const result = await controller.getSession("s1", {
      id: "student-1",
      role: "STUDENT",
    });

    expect(result).toEqual({ status: "SUCCESS", data: mockSession });
  });

  it("completeSession concludes session early", async () => {
    const mockSession = { id: "s1", currentRound: 1, isCompleted: true, messages: [] };
    mockService.completeSession.mockResolvedValue(mockSession);

    const result = await controller.completeSession("s1", {
      id: "student-1",
      role: "STUDENT",
    });

    expect(result).toEqual({ status: "SUCCESS", data: mockSession });
  });

  it("createOrGetSession delegates reviewSubmissionId + caseId payload for REVIEW_STUDY", async () => {
    const mockSession = {
      id: "s-review",
      reasoningId: null,
      reviewSubmissionId: "33333333-3333-3333-8333-333333333333",
      caseId: "44444444-4444-4444-8444-444444444444",
      learningMode: "REVIEW_STUDY",
      attemptId: null,
      currentRound: 1,
      isCompleted: false,
      messages: [],
    };
    mockService.createOrGetSession.mockResolvedValue(mockSession);

    const result = await controller.createOrGetSession(
      {
        reviewSubmissionId: "33333333-3333-3333-8333-333333333333",
        caseId: "44444444-4444-4444-8444-444444444444",
      },
      { id: "student-1", role: "STUDENT" },
    );

    expect(result).toEqual({ status: "SUCCESS", data: mockSession });
    expect(mockService.createOrGetSession).toHaveBeenCalledWith("student-1", {
      reviewSubmissionId: "33333333-3333-3333-8333-333333333333",
      caseId: "44444444-4444-4444-8444-444444444444",
    }, undefined);
  });

  it.each([["en", "en"], ["vi", "vi"], ["fr", undefined], ["vi, en", undefined]])(
    "passes only supported locales to generation for header %s",
    async (header, expected) => {
      const user = { id: "student-1", role: "STUDENT" };
      const create = { reasoningId: "22222222-2222-2222-2222-222222222222" };
      const reply = { reply: "42" };
      await controller.createOrGetSession(create, user, header);
      await controller.sendReply("s1", reply, user, header);
      expect(mockService.createOrGetSession).toHaveBeenCalledWith(user.id, create, expected);
      expect(mockService.sendReply).toHaveBeenCalledWith(user.id, "s1", reply, expected);
    },
  );
});
