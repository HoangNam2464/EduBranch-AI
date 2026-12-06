import { IsArray, IsIn, IsInt, IsISO8601, IsOptional, IsString, Min, ValidateIf } from "class-validator";

export const LATE_POLICIES = ["ALLOW_LATE_WITH_TAG", "CLOSE_AFTER_DEADLINE"] as const;
export type LatePolicy = (typeof LATE_POLICIES)[number];

export class UpdateCaseDto {
  @IsOptional()
  @IsString({ message: "title must be a string" })
  title?: string;

  @IsOptional()
  @IsString({ message: "description must be a string" })
  description?: string;

  @IsOptional()
  @IsString({ message: "contextText must be a string" })
  contextText?: string;

  @IsOptional()
  @IsString({ message: "problemText must be a string" })
  problemText?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt({ message: "maxAttempts must be an integer or null" })
  @Min(1, { message: "maxAttempts must be at least 1" })
  maxAttempts?: number | null;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsISO8601({}, { message: "dueAt must be a valid ISO-8601 timestamp or null" })
  dueAt?: string | null;

  @IsOptional()
  @IsIn(LATE_POLICIES, {
    message: "latePolicy must be ALLOW_LATE_WITH_TAG or CLOSE_AFTER_DEADLINE",
  })
  latePolicy?: LatePolicy;

  @IsOptional()
  @IsArray({ message: "nodes must be an array" })
  nodes?: any[];
}
