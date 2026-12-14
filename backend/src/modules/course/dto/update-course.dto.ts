import { Transform } from "class-transformer";
import { Matches, IsInt, Min, Max, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class UpdateCourseDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: "Course name must be at least 2 characters" })
  @MaxLength(200, { message: "Course name too long" })
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000, { message: "Description too long" })
  description?: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString({ message: "Course code is required" })
  @IsNotEmpty({ message: "Course code is required" })
  @MaxLength(32, { message: "Course code must be at most 32 characters" })
  courseCode!: string;

  /** Starting year of the academic year, e.g. 2026 for 2026–2027. */
  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(9998)
  academicYear?: number | null;

  @IsOptional()
  @Transform(({ value }) => typeof value === "string" ? value.trim().toUpperCase() : value)
  @Matches(/^[A-Z0-9][A-Z0-9._-]{0,31}$/)
  sectionCode?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3)
  semester?: number | null;
}
