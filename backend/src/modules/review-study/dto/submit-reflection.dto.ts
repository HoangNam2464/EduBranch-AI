import { Transform } from "class-transformer";
import { IsString, MaxLength, MinLength } from "class-validator";

export class SubmitReflectionDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(10, { message: "reflectionText must be at least 10 characters long" })
  @MaxLength(3000, { message: "reflectionText must not exceed 3000 characters" })
  reflectionText!: string;
}
