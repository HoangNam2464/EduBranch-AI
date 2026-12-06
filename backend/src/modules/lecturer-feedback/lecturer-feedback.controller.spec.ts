import { Test, TestingModule } from "@nestjs/testing";
import { LecturerFeedbackController } from "./lecturer-feedback.controller";
import { LecturerFeedbackService } from "./lecturer-feedback.service";

describe("LecturerFeedbackController", () => {
  let controller: LecturerFeedbackController;

  const mockService = {
    create: jest.fn(),
    getQueue: jest.fn(),
    suggestDraft: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LecturerFeedbackController],
      providers: [
        {
          provide: LecturerFeedbackService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<LecturerFeedbackController>(LecturerFeedbackController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("create (E6)", () => {
    it("should call service.create and return SUCCESS envelope", async () => {
      const user = { id: "lec-1", role: "LECTURER" };
      const dto = {
        branchingAttemptId: "22222222-2222-2222-2222-222222222222",
        feedbackText: "Good logical argument in step 2.",
      };

      const mockData = { id: "fb-1", lecturerId: "lec-1", ...dto };
      mockService.create.mockResolvedValueOnce(mockData);

      const res = await controller.create(dto, user);
      expect(mockService.create).toHaveBeenCalledWith("lec-1", dto);
      expect(res).toEqual({
        status: "SUCCESS",
        data: mockData,
      });
    });
  });

  describe("getQueue (E7)", () => {
    it("should call service.getQueue and return SUCCESS envelope", async () => {
      const user = { id: "lec-1", role: "LECTURER" };
      const query = { courseId: "55555555-5555-5555-5555-555555555555" };
      const mockData = { items: [] };
      mockService.getQueue.mockResolvedValueOnce(mockData);

      const res = await controller.getQueue(query, user);
      expect(mockService.getQueue).toHaveBeenCalledWith("lec-1", query);
      expect(res).toEqual({
        status: "SUCCESS",
        data: mockData,
      });
    });
  });

  describe("suggest (C8 / Spec 024)", () => {
    it("should call service.suggestDraft and return SUCCESS envelope without persisting", async () => {
      const user = { id: "lec-1", role: "LECTURER" };
      const dto = {
        reviewSubmissionId: "33333333-3333-3333-3333-333333333333",
        locale: "vi" as const,
      };
      const mockDraft = {
        suggestedText: "Nhận xét định tính không chấm điểm.",
        model: "gemini-3.5-flash",
      };
      mockService.suggestDraft.mockResolvedValueOnce(mockDraft);

      const res = await controller.suggest(dto, user);
      expect(mockService.suggestDraft).toHaveBeenCalledWith("lec-1", dto);
      expect(mockService.create).not.toHaveBeenCalled();
      expect(res).toEqual({
        status: "SUCCESS",
        data: mockDraft,
      });
    });
  });
});
