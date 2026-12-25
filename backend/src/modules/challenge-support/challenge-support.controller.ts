import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  ForbiddenException,
  ParseUUIDPipe,
} from "@nestjs/common";
import { ChallengeSupportService } from "./challenge-support.service";
import { CreateSessionDto } from "./dto/create-session.dto";
import { SendReplyDto } from "./dto/send-reply.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";

function challengeLocale(header: unknown): "vi" | "en" | undefined {
  return header === "vi" || header === "en" ? header : undefined;
}

@Roles("STUDENT")
@Controller("challenge-support")
export class ChallengeSupportController {
  constructor(private readonly service: ChallengeSupportService) {}

  @Post("sessions")
  @HttpCode(HttpStatus.OK)
  async createOrGetSession(
    @Body() dto: CreateSessionDto,
    @CurrentUser() user: { id: string; role: string },
    @Headers("x-challenge-locale") locale?: string,
  ) {
    if (user.role !== "STUDENT") {
      throw new ForbiddenException("Only students can use challenge support");
    }
    const session = await this.service.createOrGetSession(user.id, dto, challengeLocale(locale));
    return {
      status: "SUCCESS",
      data: session,
    };
  }

  @Post("sessions/:id/replies")
  @HttpCode(HttpStatus.OK)
  async sendReply(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: SendReplyDto,
    @CurrentUser() user: { id: string; role: string },
    @Headers("x-challenge-locale") locale?: string,
  ) {
    if (user.role !== "STUDENT") {
      throw new ForbiddenException("Only students can reply to challenge support");
    }
    const session = await this.service.sendReply(user.id, id, dto, challengeLocale(locale));
    return {
      status: "SUCCESS",
      data: session,
    };
  }

  @Get("sessions/:id")
  async getSession(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const session = await this.service.getSession(user.id, id);
    return {
      status: "SUCCESS",
      data: session,
    };
  }

  @Post("sessions/:id/complete")
  @HttpCode(HttpStatus.OK)
  async completeSession(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "STUDENT") {
      throw new ForbiddenException("Only students can complete challenge support");
    }
    const session = await this.service.completeSession(user.id, id);
    return {
      status: "SUCCESS",
      data: session,
    };
  }
}
