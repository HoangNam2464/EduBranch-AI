import { IsOptional, IsUUID } from "class-validator";

export class SubmissionQueueQueryDto {
  @IsOptional()
  @IsUUID("all", { message: "courseId must be a valid UUID" })
  courseId?: string;

  @IsOptional()
  @IsUUID("all", { message: "caseId must be a valid UUID" })
  caseId?: string;
}
