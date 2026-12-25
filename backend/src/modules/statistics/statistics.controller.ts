import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { StatisticsService } from "./statistics.service";

@Controller()
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Roles("LECTURER")
  @Get("cases/:caseId/statistics")
  async getStatistics(
    @Param("caseId", ParseUUIDPipe) caseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.statisticsService.getCaseStatistics(caseId, user.id);
    return {
      status: "SUCCESS",
      data,
    };
  }
}
