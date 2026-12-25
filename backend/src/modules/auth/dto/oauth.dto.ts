import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class OAuthAuthorizeQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(512)
  redirectUri?: string;

  @IsOptional()
  @IsIn(["STUDENT", "LECTURER"])
  roleHint?: "STUDENT" | "LECTURER";

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(512)
  returnUrl?: string;

  @IsOptional()
  @Transform(({ value }) => value === true || value === "true")
  @IsBoolean()
  rememberMe?: boolean;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(256)
  codeChallenge?: string;
}

export class OAuthExchangeDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2048)
  code?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(8192)
  idToken?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(512)
  redirectUri?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2048)
  state?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(256)
  codeVerifier?: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class OAuthCompleteOnboardingDto {
  @Transform(trim)
  @IsString()
  @MinLength(16)
  @MaxLength(4096)
  onboardingToken!: string;

  @IsEnum(["LECTURER", "STUDENT"], { message: "Role must be LECTURER or STUDENT" })
  role!: "LECTURER" | "STUDENT";

  @Transform(trim)
  @IsString()
  @MinLength(2, { message: "Full name must be at least 2 characters" })
  @MaxLength(100, { message: "Full name too long" })
  fullName!: string;

  @ValidateIf(
    (o: OAuthCompleteOnboardingDto) => o.role === "STUDENT" || o.studentCode !== undefined,
  )
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: "Student code is required for STUDENT accounts" })
  @MaxLength(64)
  studentCode?: string;

  @ValidateIf(
    (o: OAuthCompleteOnboardingDto) => o.role === "LECTURER" || o.department !== undefined,
  )
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: "Department is required for LECTURER accounts" })
  @MaxLength(255)
  department?: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class OAuthVerifyLinkPasswordDto {
  @Transform(trim)
  @IsString()
  @MinLength(16)
  @MaxLength(256)
  linkTicket!: string;

  @IsString()
  @MinLength(1, { message: "Password is required" })
  @MaxLength(72)
  password!: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class OAuthRequestLinkEmailDto {
  @Transform(trim)
  @IsString()
  @MinLength(16)
  @MaxLength(256)
  linkTicket!: string;

  @IsOptional()
  @IsIn(["vi", "en"])
  locale?: "vi" | "en";
}

export class OAuthConfirmLinkEmailDto {
  @Transform(trim)
  @IsString()
  @MinLength(16)
  @MaxLength(256)
  token!: string;

  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}
