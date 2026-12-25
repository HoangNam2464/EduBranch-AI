import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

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
