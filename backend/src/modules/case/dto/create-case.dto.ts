import { Transform } from "class-transformer";
import { Equals, IsString, IsUUID, MaxLength, MinLength, ValidateIf } from "class-validator";

export class CreateCaseDto {
  @IsUUID("all", { message: "courseId must be a valid UUID" })
  courseId: string;

  @Equals("REVIEW_STUDY", { message: "Manual case creation only supports REVIEW_STUDY in MVP" })
  learningMode: "REVIEW_STUDY";

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString({ message: "title must be a string" })
  @MinLength(1, { message: "title is required" })
  @MaxLength(500, { message: "title cannot exceed 500 characters" })
  title: string;

  @ValidateIf((_obj, value) => value !== undefined)
  @IsString({ message: "description must be a string" })
  @MaxLength(5000, { message: "description cannot exceed 5000 characters" })
  description?: string;

  @ValidateIf((_obj, value) => value !== undefined)
  @IsString({ message: "contextText must be a string" })
  @MaxLength(20000, { message: "contextText cannot exceed 20000 characters" })
  contextText?: string;

  @ValidateIf((_obj, value) => value !== undefined)
  @IsString({ message: "problemText must be a string" })
  @MaxLength(20000, { message: "problemText cannot exceed 20000 characters" })
  problemText?: string;
}
