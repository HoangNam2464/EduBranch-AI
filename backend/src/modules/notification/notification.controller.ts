import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { NotificationService } from "./notification.service";

/**
 * In-App Notification Tray API (Spec 025 / OPT-D #9, E5).
 * Strictly isolated to the authenticated principal (`req.user.id`).
 */
@UseGuards(JwtAuthGuard)
@Roles("STUDENT", "LECTURER", "ADMIN")
@Controller("notifications")
export class NotificationController {
  constructor(private readonly notifications: NotificationService) {}

  @Get()
  async list(@CurrentUser() user: { id: string }) {
    return {
      status: "SUCCESS",
      data: await this.notifications.listForUser(user.id),
    };
  }

  @Patch(":id/read")
  async markRead(
    @CurrentUser() user: { id: string },
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return {
      status: "SUCCESS",
      data: await this.notifications.markRead(user.id, id),
    };
  }

  @Post("read-all")
  @HttpCode(200)
  async markAllRead(@CurrentUser() user: { id: string }) {
    return {
      status: "SUCCESS",
      data: await this.notifications.markAllRead(user.id),
    };
  }
}
