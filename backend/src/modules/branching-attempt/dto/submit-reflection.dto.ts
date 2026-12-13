import { Transform } from "class-transformer";
import { IsString, Matches, MinLength } from "class-validator";

export class SubmitReflectionDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: "Reflection text must not be empty" })
  // HTML textarea maxlength counts UTF-16 code units, including both halves of a surrogate pair.
  @Matches(/^[\s\S]{1,2000}$/, { message: "Reflection text cannot exceed 2000 characters" })
  reflectionText!: string;
}
