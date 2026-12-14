import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  Controller,
  Delete,
  ExceptionFilter,
  ForbiddenException,
  Get,
  Header,
  StreamableFile,
  Param,
  ParseUUIDPipe,
  Patch,
  PayloadTooLargeException,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
  Body,
} from "@nestjs/common";
import { isUtf8 } from "node:buffer";
import { FileInterceptor } from "@nestjs/platform-express";
import { MaterialService, resolveMaxUploadBytes, resolveMaxUploadMb } from "./material.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { UpdateMaterialDto } from "./dto/update-material.dto";

/** Browsers send UTF-8 filenames while the multipart parser defaults to Latin-1. */
export function decodeMaterialFilename(name: string): string {
  if (/[\u0100-\u{10FFFF}]/u.test(name)) return name;
  const bytes = Buffer.from(name, "latin1");
  return isUtf8(bytes) ? bytes.toString("utf8") : name;
}

/**
 * Converts Multer stream-cutoff PayloadTooLargeException (LIMIT_FILE_SIZE) into
 * the canonical HTTP 400 Bad Request contract ("File exceeds maximum allowed size (50MB)")
 * while aborting oversized streams at the upload boundary.
 */
@Catch(PayloadTooLargeException)
export class MulterFileSizeExceptionFilter implements ExceptionFilter {
  catch(_exception: PayloadTooLargeException, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse();
    const maxMb = resolveMaxUploadMb();
    const badReq = new BadRequestException(`File exceeds maximum allowed size (${maxMb}MB)`);
    res.status(400).json(badReq.getResponse());
  }
}

/**
 * MaterialController — Flow 1: Material Ingestion & RAG
 *
 * All routes require JWT authentication (global guard).
 *
 * POST   /api/v1/courses/:courseId/materials  — Upload PDF/DOCX material
 * GET    /api/v1/courses/:courseId/materials  — List materials for a course
 * GET    /api/v1/materials/:id                — Get material details
 * DELETE /api/v1/materials/:id                — Delete material
 * PATCH  /api/v1/materials/:id                — Rename material metadata
 */
@Controller()
export class MaterialController {
  constructor(private readonly materialService: MaterialService) {}

  @Roles("LECTURER")
  @Post("courses/:courseId/materials")
  @UseFilters(MulterFileSizeExceptionFilter)
  @UseInterceptors(
    FileInterceptor("file", {
      limits: {
        // Busboy emits LIMIT_FILE_SIZE at fileSize === limit (>=), so +1 allows exact MAX_UPLOAD_SIZE_MB files while still aborting streams > limit.
        get fileSize() {
          return resolveMaxUploadBytes() + 1;
        },
      },
    }),
  )
  async uploadCourseMaterial(
    @Param("courseId", new ParseUUIDPipe()) courseId: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can upload course materials");
    }
    if (file?.originalname) file.originalname = decodeMaterialFilename(file.originalname);
    const result = await this.materialService.uploadMaterial(courseId, file, user.id);
    return {
      status: "SUCCESS",
      data: result,
    };
  }

  @Get("courses/:courseId/materials")
  async getCourseMaterials(
    @Param("courseId", new ParseUUIDPipe()) courseId: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can view course materials");
    }
    const materials = await this.materialService.getMaterialsByCourse(courseId, user.id);
    return {
      status: "SUCCESS",
      data: materials,
    };
  }

  @Get("materials/:id")
  async getMaterialById(
    @Param("id", new ParseUUIDPipe()) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can view course materials");
    }
    const material = await this.materialService.getMaterialById(id, user.id);
    return {
      status: "SUCCESS",
      data: material,
    };
  }

  @Roles("LECTURER")
  @Get("materials/:id/file")
  @Header("Cache-Control", "private, no-store")
  @Header("X-Content-Type-Options", "nosniff")
  async getOriginalFile(
    @Param("id", new ParseUUIDPipe()) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") throw new ForbiddenException();
    const file = await this.materialService.getOriginalFile(id, user.id);
    return new StreamableFile(file.stream, { type: file.mime, disposition: "attachment" });
  }

  @Roles("LECTURER")
  @Get("materials/:id/chunks")
  async getMaterialChunks(
    @Param("id", new ParseUUIDPipe()) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only the course-owning lecturer can view material chunks");
    }
    const chunksSummary = await this.materialService.getMaterialChunks(id, user.id);
    return {
      status: "SUCCESS",
      data: chunksSummary,
    };
  }

  @Delete("materials/:id")
  async deleteMaterial(
    @Param("id", new ParseUUIDPipe()) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can delete course materials");
    }
    const result = await this.materialService.deleteMaterial(id, user.id);
    return { status: "SUCCESS", data: result };
  }

  @Patch("materials/:id")
  async updateMaterial(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMaterialDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    if (user.role !== "LECTURER") {
      throw new ForbiddenException("Only lecturers can update course materials");
    }
    const result = await this.materialService.updateMaterial(id, user.id, dto);
    return { status: "SUCCESS", data: result };
  }
}
