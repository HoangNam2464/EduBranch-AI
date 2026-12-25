import { Transform } from "class-transformer";
import {
  IsEmail,
  IsEnum,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from "class-validator";
import { Role } from "../auth.types";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class RegisterDto {
  @Transform(trim)
  @IsEmail({}, { message: "Invalid email format" })
  email!: string;

  @IsString()
  @MinLength(8, { message: "Password must be at least 8 characters" })
  @MaxLength(72, { message: "Password too long" })
  password!: string;

  @Transform(trim)
  @IsString()
  @MinLength(2, { message: "Full name must be at least 2 characters" })
  @MaxLength(100, { message: "Full name too long" })
  fullName!: string;

  @IsEnum(["LECTURER", "STUDENT"], { message: "Role must be LECTURER or STUDENT" })
  role!: Role;

  @ValidateIf((o: RegisterDto) => o.role === "STUDENT" || o.studentCode !== undefined)
  @Transform(trim)
  @IsString({ message: "Student code must be a string" })
  @MinLength(1, { message: "Student code is required for STUDENT accounts" })
  @MaxLength(64, { message: "Student code too long" })
  studentCode?: string;

  @ValidateIf((o: RegisterDto) => o.role === "LECTURER" || o.department !== undefined)
  @Transform(trim)
  @IsString({ message: "Department must be a string" })
  @MinLength(1, { message: "Department is required for LECTURER accounts" })
  @MaxLength(255, { message: "Department too long" })
  department?: string;
}
