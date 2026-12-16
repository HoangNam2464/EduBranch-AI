import { Transform } from "class-transformer";
import { IsBoolean, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class SubjectDto {
  @Transform(({ value }) => typeof value === "string" ? value.trim().toUpperCase() : value)
  @Matches(/^[A-Z0-9][A-Z0-9._-]{0,31}$/)
  code!: string;

  @Transform(({ value }) => typeof value === "string" ? value.trim() : value)
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @IsBoolean()
  active!: boolean;
}
