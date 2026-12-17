import { Transform } from "class-transformer";
import { IsString, Matches, MinLength } from "class-validator";

export class SubmitReflectionDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(10, { message: "Reflection must contain at least 10 characters" })
  @Matches(/^[\s\S]{1,2000}$/, { message: "Reflection text cannot exceed 2000 characters" })
  reflectionText!: string;
}
