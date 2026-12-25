import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from "@nestjs/common";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { SubmitReflectionDto } from "./dto/submit-reflection.dto";
import { SubmitReviewStudyDto } from "./dto/submit-review-study.dto";
import { ReviewStudyService } from "./review-study.service";

@Controller()
export class ReviewStudyController {
  constructor(private readonly reviewStudyService: ReviewStudyService) {}

  @Roles("STUDENT")
  @Post("cases/:caseId/review-study/submit")
  @HttpCode(HttpStatus.CREATED)
  async submit(
    @Param("caseId", ParseUUIDPipe) caseId: string,
    @Body() dto: SubmitReviewStudyDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reviewStudyService.submit(caseId, user.id, dto);
    return {
      status: "SUCCESS",
      data,
    };
  }

  @Roles("STUDENT")
  @Get("cases/:caseId/review-study/submissions/me")
  async getMine(
    @Param("caseId", ParseUUIDPipe) caseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reviewStudyService.getMine(caseId, user.id);
    return {
      status: "SUCCESS",
      data,
    };
  }

  @Roles("STUDENT", "LECTURER")
  @Get("review-study/submissions/:submissionId")
  async getById(
    @Param("submissionId", ParseUUIDPipe) submissionId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reviewStudyService.getById(submissionId, user);
    return {
      status: "SUCCESS",
      data,
    };
  }

  @Roles("STUDENT")
  @Post("review-study/submissions/:submissionId/reflection")
  @HttpCode(HttpStatus.OK)
  async submitReflection(
    @Param("submissionId", ParseUUIDPipe) submissionId: string,
    @Body() dto: SubmitReflectionDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reviewStudyService.submitReflection(submissionId, user.id, dto);
    return {
      status: "SUCCESS",
      data,
    };
  }

  @Roles("STUDENT")
  @Get("review-study/submissions/:submissionId/feedback")
  async getFeedback(
    @Param("submissionId", ParseUUIDPipe) submissionId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const data = await this.reviewStudyService.getFeedback(submissionId, user.id);
    return {
      status: "SUCCESS",
      data,
    };
  }
}
