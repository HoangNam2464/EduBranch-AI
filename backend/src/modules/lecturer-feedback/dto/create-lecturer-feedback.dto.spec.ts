import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";
import { CreateLecturerFeedbackDto } from "./create-lecturer-feedback.dto";

describe("Feedback letter count", () => {
  it.each([
    ["abcdefghij 101! 🤔",false],
    ["abcdefghij",false],
    ["abcdefghijđ",true],
    ["  Bạn làm tốt lắm!  ".normalize("NFD"),true],
    ["a".repeat(3001),false],
  ] as const)("validates feedback %#", (feedbackText, valid) => {
    const dto = plainToInstance(CreateLecturerFeedbackDto, {
      branchingAttemptId: "123e4567-e89b-42d3-a456-426614174000",
      feedbackText,
    });
    expect(validateSync(dto).length === 0).toBe(valid);
  });
});
