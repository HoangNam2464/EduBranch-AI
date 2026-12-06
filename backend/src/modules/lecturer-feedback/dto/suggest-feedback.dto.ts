import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

/**
 * SuggestFeedbackDto — Body for POST /api/v1/lecturer-feedback/suggest (Spec 024 / C8).
 * Exactly one of branchingAttemptId or reviewSubmissionId must be provided (XOR).
 * Generates a qualitative draft ONLY; never writes to lecturer_feedback.
 */
export class SuggestFeedbackDto {
  @IsOptional()
  @IsUUID()
  branchingAttemptId?: string;

  @IsOptional()
  @IsUUID()
  reviewSubmissionId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  lecturerGuidance?: string;

  @IsOptional()
  @IsIn(["vi", "en"])
  locale?: "vi" | "en";
}
