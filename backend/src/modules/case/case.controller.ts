import {
  Controller,
  Query,
  Delete,
  Post,
  Get,
  Put,
  Patch,
  Body,
  Headers,
  Param,
  HttpCode,
  HttpStatus,
  BadRequestException,
  ForbiddenException,
  ParseUUIDPipe,
} from "@nestjs/common";
import { CaseService } from "./case.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { UpdateCaseNodeDto } from "./dto/update-case-node.dto";
import { UpdateCaseStatusDto } from "./dto/update-case-status.dto";
import { GenerateCaseDto } from "./dto/generate-case.dto";
import { CreateCaseDto } from "./dto/create-case.dto";
import { UpdateCaseDto } from "./dto/update-case.dto";

/**
 * CaseController — Flow 2: AI Case Generation & Lecturer Review Lifecycle
 *
 * Routes (automatically prefixed with /api/v1):
 *   POST  /api/v1/cases                  (Lecturer only — Manual REVIEW_STUDY draft)
 *   POST  /api/v1/cases/generate         (Lecturer only)
 *   GET   /api/v1/courses/:courseId/cases (Lecturer or Student)
 *   GET   /api/v1/cases/:id              (Lecturer: full tree; Student: published metadata only)
 *   POST  /api/v1/cases/:id/versions     (Lecturer course owner — clone PUBLISHED case into new DRAFT version)
 *   GET   /api/v1/cases/:id/versions     (Lecturer course owner or Admin — version history & student activity counts)
 *   PUT   /api/v1/cases/:id              (Lecturer course owner only)
 *   PUT   /api/v1/cases/:id/nodes/:nodeId (Lecturer course owner only)
 *   PATCH /api/v1/cases/:id/status       (Lecturer course owner only)
 */
@Controller()
export class CaseController {
  constructor(private readonly caseService: CaseService) {}

  @Roles("LECTURER")
  @Post("cases")
  @HttpCode(HttpStatus.CREATED)
  async createCase(
    @Body() body: CreateCaseDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can create cases");
    }
    const result = await this.caseService.createCase(user.id, body);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Roles("LECTURER")
  @Post("cases/generate")
  @HttpCode(HttpStatus.CREATED)
  async generateCase(
    @Body() body: GenerateCaseDto,
    @CurrentUser() user: { id: string; role: string },
    @Headers("idempotency-key") idempotencyHeader?: string,
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can generate cases");
    }
    const headerKey = typeof idempotencyHeader === "string" ? idempotencyHeader.trim() : "";
    const bodyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
    if (headerKey) {
      if (headerKey.length < 8 || headerKey.length > 128) {
        throw new BadRequestException("Idempotency-Key header must be between 8 and 128 characters");
      }
      if (bodyKey && bodyKey !== headerKey) {
        throw new BadRequestException("Idempotency-Key header does not match body idempotencyKey");
      }
    }
    const effectiveDto: GenerateCaseDto = {
      ...body,
      ...(headerKey || bodyKey ? { idempotencyKey: bodyKey || headerKey } : {}),
    };
    const result = await this.caseService.generateCase(body.courseId, user.id, effectiveDto);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Roles("LECTURER")
  @Patch("cases/:id/archive")
  async archiveCase(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.caseService.manageFamily(id, user.id, "archive");
    return { status: "SUCCESS", data };
  }

  @Roles("LECTURER")
  @Patch("cases/:id/restore")
  async restoreCase(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.caseService.manageFamily(id, user.id, "restore");
    return { status: "SUCCESS", data };
  }

  @Roles("LECTURER")
  @Delete("cases/:id")
  async deleteCase(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.caseService.manageFamily(id, user.id, "delete");
    return { status: "SUCCESS", data };
  }

  @Get("courses/:courseId/cases")
  async getCasesByCourse(
    @Param("courseId", ParseUUIDPipe) courseId: string,
    @CurrentUser() user: { id: string; role: string },
    @Query("archived") archived?: string,
  ) {
    const cases = await this.caseService.getCasesByCourse(courseId, user, archived === "true");
    return {
      status: "SUCCESS",
      data: cases,
    };
  }

  @Get("cases/:id")
  async getCaseById(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const caseData = await this.caseService.getCaseById(id, user.role, user.id);
    return {
      status: "SUCCESS",
      data: caseData,
    };
  }

  @Roles("LECTURER")
  @Post("cases/:id/versions")
  @HttpCode(HttpStatus.CREATED)
  async createCaseVersion(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can create case versions");
    }
    const created = await this.caseService.createCaseVersion(id, user.id);
    return {
      status: "SUCCESS",
      data: created,
    };
  }

  @Roles("LECTURER", "ADMIN")
  @Get("cases/:id/versions")
  async getCaseVersions(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    const versions = await this.caseService.listCaseVersions(id, user);
    return {
      status: "SUCCESS",
      data: versions,
    };
  }

  @Roles("LECTURER")
  @Put("cases/:id")
  async updateCase(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateCaseDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can edit cases");
    }
    const updated = await this.caseService.updateCase(id, user.id, body);
    return {
      status: "SUCCESS",
      data: updated,
    };
  }

  @Roles("LECTURER")
  @Put("cases/:id/nodes/:nodeId")
  async updateCaseNode(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("nodeId", ParseUUIDPipe) nodeId: string,
    @Body() body: UpdateCaseNodeDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can edit cases");
    }
    const updated = await this.caseService.updateCaseNode(id, nodeId, user.id, body);
    return {
      status: "SUCCESS",
      data: updated,
    };
  }

  @Roles("LECTURER")
  @Patch("cases/:id/status")
  async updateCaseStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateCaseStatusDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can change case lifecycle status");
    }
    const result = await this.caseService.updateCaseStatus(id, user.id, body.status);
    return {
      status: "SUCCESS",
      data: result,
    };
  }
}
