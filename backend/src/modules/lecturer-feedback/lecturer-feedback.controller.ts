import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { CreateLecturerFeedbackDto } from "./dto/create-lecturer-feedback.dto";
import { SubmissionQueueQueryDto } from "./dto/submission-queue-query.dto";
import { SuggestFeedbackDto } from "./dto/suggest-feedback.dto";
import { LecturerFeedbackService } from "./lecturer-feedback.service";

/**
 * LecturerFeedbackController — E6, E7 routes (contracts/api.md §B).
 * Prefixed with /api/v1 by global prefix in main.ts.
 * Controller uses @Controller() without route prefix.
 */
@Controller()
export class LecturerFeedbackController {
  constructor(private readonly feedbackService: LecturerFeedbackService) {}

  /**
   * E6: POST /api/v1/lecturer-feedback
   * LECTURER role. Leave qualitative feedback on student work.
   */
  @Roles("LECTURER")
  @Post("lecturer-feedback")
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() dto: CreateLecturerFeedbackDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.feedbackService.create(user.id, dto);
    return {
      status: "SUCCESS",
      data,
    };
  }

  /**
   * C8: POST /api/v1/lecturer-feedback/suggest
   * LECTURER role. Generate qualitative AI draft feedback (Zero AI Grading; never auto-saved).
   */
  @Roles("LECTURER")
  @Post("lecturer-feedback/suggest")
  @HttpCode(HttpStatus.OK)
  async suggest(
    @Body() dto: SuggestFeedbackDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.feedbackService.suggestDraft(user.id, dto);
    return {
      status: "SUCCESS",
      data,
    };
  }

  /**
   * E7: GET /api/v1/lecturer-feedback/submissions
   * LECTURER role. Submissions queue across courses/cases owned by lecturer.
   */
  @Roles("LECTURER")
  @Get("lecturer-feedback/submissions")
  @Header("Cache-Control", "private, no-store")
  @Header("Vary", "Prefer")
  async getQueue(
    @Query() query: SubmissionQueueQueryDto,
    @CurrentUser() user: { id: string; role: string },
    @Headers("prefer") prefer?: string,
  ) {
    const data = await this.feedbackService.getQueue(user.id, query);
    if (prefer === "return=minimal") {
      // Statistics shows only the five most recent submissions, already sorted by the queue.
      const items = data.items.slice(0, 5).map((row) => ({
        targetType: row.targetType,
        targetId: row.targetId,
        caseId: row.caseId,
        studentName: row.studentName,
        submittedAt: row.submittedAt,
        submissionStatus: row.submissionStatus,
        feedbackStatus: row.feedbackStatus,
      }));
      return { status: "SUCCESS", data: { items } };
    }
    return {
      status: "SUCCESS",
      data,
    };
  }
}
