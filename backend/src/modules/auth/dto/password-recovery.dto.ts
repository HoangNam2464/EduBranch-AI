import { Transform } from "class-transformer";
import {
  IsEmail,
  IsByteLength,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class ForgotPasswordDto {
  @Transform(trim)
  @IsEmail({}, { message: "Invalid email format" })
  email!: string;

  @IsOptional()
  @IsIn(["vi", "en"])
  locale?: "vi" | "en";
}

export class ResetPasswordDto {
  @Transform(trim)
  @IsString()
  @MinLength(16, { message: "Invalid password reset token" })
  @MaxLength(256, { message: "Invalid password reset token" })
  token!: string;

  @IsString()
  @MinLength(8, { message: "Password must be at least 8 characters" })
  @MaxLength(72, { message: "Password too long" })
  newPassword!: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1, { message: "Current password is required" })
  @MaxLength(128, { message: "Password too long" })
  currentPassword!: string;

  @IsString()
  @MinLength(8, { message: "Password must be at least 8 characters" })
  @IsByteLength(8, 72, { message: "Password too long" })
  newPassword!: string;
}
