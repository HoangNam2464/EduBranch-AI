import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Optional,
  Param,
  Post,
  Query,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { OAuthService } from "./oauth.service";
import { RegisterDto } from "./dto/register.dto";
import { AdminLoginDto, LoginDto } from "./dto/login.dto";
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from "./dto/password-recovery.dto";
import {
  OAuthAuthorizeQueryDto,
  OAuthCompleteOnboardingDto,
  OAuthConfirmLinkEmailDto,
  OAuthExchangeDto,
  OAuthRequestLinkEmailDto,
  OAuthVerifyLinkPasswordDto,
} from "./dto/oauth.dto";
import { Public } from "./decorators/public.decorator";
import { CurrentUser } from "./decorators/current-user.decorator";
import { RateLimit } from "./decorators/rate-limit.decorator";
import { RateLimiterGuard } from "./guards/rate-limiter.guard";

/**
 * AuthController — Authentication, Session, Password Recovery & OAuth 2.0 / OIDC endpoints.
 */
@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    @Optional() private readonly oauthService?: OAuthService,
  ) {}

  private requireOAuth(): OAuthService {
    if (!this.oauthService) {
      throw new ServiceUnavailableException({
        statusCode: 503,
        error: "Service Unavailable",
        code: "OAUTH_PROVIDER_NOT_CONFIGURED",
        message: "OAuth service is not configured",
      });
    }
    return this.oauthService;
  }

  private extractClientMeta(req?: Request) {
    const ua = req?.headers?.["user-agent"];
    return {
      ipAddress: req?.ip ?? null,
      userAgent: typeof ua === "string" ? ua : null,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterDto, @Req() req?: Request) {
    const result = req
      ? await this.authService.register(dto, this.extractClientMeta(req))
      : await this.authService.register(dto);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto, @Req() req?: Request) {
    const result = req
      ? await this.authService.login(dto, this.extractClientMeta(req))
      : await this.authService.login(dto);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("admin/login")
  @HttpCode(HttpStatus.OK)
  async loginAdmin(@Body() dto: AdminLoginDto, @Req() req?: Request) {
    const data = await this.authService.loginAdmin(dto, req && this.extractClientMeta(req));
    return { status: "SUCCESS", data };
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() user: { id: string; sessionId?: string }) {
    const result = await this.authService.logout(user.id, user.sessionId);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Get("me")
  async getProfile(
    @CurrentUser()
    user: { id: string; email: string; role: string; sessionId?: string },
  ) {
    const profile = await this.authService.validateToken(
      (user.sessionId
        ? { sub: user.id, sid: user.sessionId }
        : { sub: user.id }) as any,
    );
    return {
      status: "SUCCESS",
      data: profile,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("forgot-password")
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    const result = await this.authService.forgotPassword(dto);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    const result = await this.authService.resetPassword(dto);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("change-password")
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: { id: string },
    @Body() dto: ChangePasswordDto,
  ) {
    const result = await this.authService.changePassword(user.id, dto);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @Get("oauth/:provider/authorize")
  async oauthAuthorize(
    @Param("provider") provider: string,
    @Query() query: OAuthAuthorizeQueryDto,
  ) {
    const result = this.requireOAuth().getAuthorizationUrl(provider, query);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("oauth/:provider/exchange")
  @HttpCode(HttpStatus.OK)
  async oauthExchange(
    @Param("provider") provider: string,
    @Body() dto: OAuthExchangeDto,
    @Req() req?: Request,
  ) {
    const result = await this.requireOAuth().exchange(
      provider,
      dto,
      this.extractClientMeta(req),
    );
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("oauth/complete-onboarding")
  @HttpCode(HttpStatus.CREATED)
  async oauthCompleteOnboarding(
    @Body() dto: OAuthCompleteOnboardingDto,
    @Req() req?: Request,
  ) {
    const result = await this.requireOAuth().completeOnboarding(
      dto,
      this.extractClientMeta(req),
    );
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("oauth/verify-link-password")
  @HttpCode(HttpStatus.OK)
  async oauthVerifyLinkPassword(
    @Body() dto: OAuthVerifyLinkPasswordDto,
    @Req() req?: Request,
  ) {
    const result = await this.requireOAuth().verifyLinkWithPassword(
      dto,
      this.extractClientMeta(req),
    );
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("oauth/request-link-email")
  @HttpCode(HttpStatus.OK)
  async oauthRequestLinkEmail(@Body() dto: OAuthRequestLinkEmailDto) {
    const result = await this.requireOAuth().requestLinkVerificationEmail(dto);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Public()
  @UseGuards(RateLimiterGuard)
  @RateLimit()
  @Post("oauth/confirm-link-email")
  @HttpCode(HttpStatus.OK)
  async oauthConfirmLinkEmail(
    @Body() dto: OAuthConfirmLinkEmailDto,
    @Req() req?: Request,
  ) {
    const result = await this.requireOAuth().confirmLinkVerificationEmail(
      dto,
      this.extractClientMeta(req),
    );
    return {
      status: "SUCCESS",
      data: result,
    };
  }
}
