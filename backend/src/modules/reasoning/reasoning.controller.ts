import { Body, Controller, Get, Param, ParseUUIDPipe, Put } from "@nestjs/common";
import { Transform } from "class-transformer";
import { IsString, MaxLength, MinLength } from "class-validator";
import { ReasoningService } from "./reasoning.service";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

export class UpdateReasoningByIdDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: "Reasoning text must not be empty" })
  @MaxLength(2000, { message: "Reasoning text cannot exceed 2000 characters" })
  reasoningText!: string;
}

@Controller()
export class ReasoningController {
  constructor(private readonly reasoningService: ReasoningService) {}

  @Roles("STUDENT")
  @Get("reasoning/:id")
  async getReasoningById(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reasoningService.getReasoningById(id, user.id);
    return {
      status: "SUCCESS",
      data,
    };
  }

  @Roles("STUDENT")
  @Put("reasoning/:id")
  async updateReasoning(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateReasoningByIdDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reasoningService.updateReasoning(id, user.id, dto.reasoningText);
    return {
      status: "SUCCESS",
      data,
    };
  }

  @Roles("STUDENT")
  @Get("branching-attempts/:attemptId/reasonings")
  async getReasoningsByAttempt(
    @Param("attemptId", ParseUUIDPipe) attemptId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reasoningService.getReasoningsByAttempt(attemptId, user.id);
    return {
      status: "SUCCESS",
      data,
    };
  }
}
