import { Transform } from "class-transformer";
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength, Equals } from "class-validator";

class PasswordLoginDto {
  @IsString()
  @MinLength(1, { message: "Password is required" })
  password!: string;

  @IsOptional()
  @IsBoolean({ message: "rememberMe must be a boolean" })
  rememberMe?: boolean;
}

export class LoginDto extends PasswordLoginDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsEmail({}, { message: "Invalid email format" })
  email!: string;
}

export class AdminLoginDto extends PasswordLoginDto {
  @Equals("admin")
  username!: "admin";
}
