import { Test, TestingModule } from "@nestjs/testing";
import { decodeMaterialFilename, MaterialController } from "./material.controller";
import { MaterialService } from "./material.service";
import { DatabaseService } from "../../common/database/database.service";
import { MinioService } from "../../common/minio/minio.service";
import { AiClientService } from "../../common/ai-client/ai-client.service";
import { BadRequestException, ForbiddenException, PayloadTooLargeException } from "@nestjs/common";
import * as request from "supertest";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";

describe("decodeMaterialFilename", () => {
  it.each(["DBS304 Đối chiếu khóa và giao dịch.docx", "Bài tập 01.pdf", "演習.pdf"])(
    "recovers UTF-8 bytes for %s",
    (name) => expect(decodeMaterialFilename(Buffer.from(name).toString("latin1"))).toBe(name),
  );
  it.each(["normal.pdf", "Résumé.docx", "Đã giải mã.pdf", "Ā.pdf", "📚.docx", "ÿ.pdf"])("keeps %s", (name) => {
    expect(decodeMaterialFilename(name)).toBe(name);
  });
});

describe("MaterialController", () => {
  let controller: MaterialController;
  let service: MaterialService;

  const mockDb = {
    query: jest.fn(),
  };

  const mockMinio = {
    putObject: jest.fn(),
    removeObject: jest.fn(),
    getBucketName: jest.fn().mockReturnValue("edubranch-materials"),
    generateSecureObjectKey: jest.fn().mockReturnValue("materials/course-123/uuid/file.pdf"),
  };

  const mockAiClient = {
    processMaterial: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MaterialController],
      providers: [
        MaterialService,
        { provide: DatabaseService, useValue: mockDb },
        { provide: MinioService, useValue: mockMinio },
        { provide: AiClientService, useValue: mockAiClient },
      ],
    }).compile();

    controller = module.get<MaterialController>(MaterialController);
    service = module.get<MaterialService>(MaterialService);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
    expect(service).toBeDefined();
  });

  describe("uploadCourseMaterial", () => {
    it("should successfully upload and process a valid PDF", async () => {
      const courseId = "11111111-1111-1111-1111-111111111111";
      const mockFile: Express.Multer.File = {
        fieldname: "file",
        originalname: "syllabus.pdf",
        encoding: "7bit",
        mimetype: "application/pdf",
        size: 1024,
        buffer: Buffer.from("%PDF-1.4\ndummy pdf content"),
        stream: null as any,
        destination: "",
        filename: "",
        path: "",
      };

      // Mock DB: course found
      mockDb.query
        .mockResolvedValueOnce({
          rows: [{ id: courseId, lecturer_id: "lecturer-1" }],
        })
        // Mock DB: insert teaching_materials
        .mockResolvedValueOnce({
          rows: [
            {
              id: "mat-123",
              original_filename: "syllabus.pdf",
              processing_status: "PENDING",
            },
          ],
        })
        // Mock DB: update status to COMPLETED
        .mockResolvedValueOnce({
          rows: [
            {
              id: "mat-123",
              original_filename: "syllabus.pdf",
              processing_status: "COMPLETED",
              chunk_count: 5,
            },
          ],
        });

      mockMinio.putObject.mockResolvedValueOnce(undefined);
      mockAiClient.processMaterial.mockResolvedValueOnce({
        status: "COMPLETED",
        material_id: "mat-123",
        chunk_count: 5,
      });

      const response = await controller.uploadCourseMaterial(courseId, mockFile, { id: "lecturer-1", role: "LECTURER" });

      expect(response.status).toBe("SUCCESS");
      expect(response.data.processing_status).toBe("COMPLETED");
      expect(response.data.chunk_count).toBe(5);
      expect(mockMinio.putObject).toHaveBeenCalled();
      expect(mockAiClient.processMaterial).toHaveBeenCalled();
    });

    it("should reject unsupported MIME types", async () => {
      const courseId = "11111111-1111-1111-1111-111111111111";
      const mockFile: Express.Multer.File = {
        fieldname: "file",
        originalname: "script.exe",
        encoding: "7bit",
        mimetype: "application/x-msdownload",
        size: 1024,
        buffer: Buffer.from("bad binary"),
        stream: null as any,
        destination: "",
        filename: "",
        path: "",
      };

      await expect(
        controller.uploadCourseMaterial(courseId, mockFile, { id: "lecturer-1", role: "LECTURER" }),
      ).rejects.toThrow("Unsupported file type");
    });
  });

  describe("getCourseMaterials", () => {
    it("should return materials list for a course", async () => {
      const courseId = "11111111-1111-1111-1111-111111111111";
      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: courseId, lecturer_id: "lecturer-1" }],
      }).mockResolvedValueOnce({
        rows: [
          {
            id: "mat-1",
            original_filename: "file1.pdf",
            processing_status: "COMPLETED",
          },
        ],
      });

      const response = await controller.getCourseMaterials(courseId, { id: "lecturer-1", role: "LECTURER" });

      expect(response.status).toBe("SUCCESS");
      expect(response.data).toHaveLength(1);
      expect(response.data[0].original_filename).toBe("file1.pdf");
    });

    it("rejects a lecturer who does not own the course", async () => {
      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: "course-1", lecturer_id: "owner-1" }],
      });

      await expect(
        controller.getCourseMaterials("course-1", { id: "lecturer-2", role: "LECTURER" }),
      ).rejects.toThrow(ForbiddenException);
    });

    it("rejects students from material upload", async () => {
      await expect(
        controller.uploadCourseMaterial("course-1", {} as Express.Multer.File, {
          id: "student-1",
          role: "STUDENT",
        }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockDb.query).not.toHaveBeenCalled();
    });

    it("rejects students from listing materials", async () => {
      await expect(
        controller.getCourseMaterials("course-1", { id: "student-1", role: "STUDENT" }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockDb.query).not.toHaveBeenCalled();
    });
  });

  describe("getMaterialById", () => {
    it("returns details only to the owning lecturer", async () => {
      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: "mat-1", original_filename: "notes.pdf", lecturer_id: "lecturer-1" }],
      });

      const response = await controller.getMaterialById("mat-1", {
        id: "lecturer-1",
        role: "LECTURER",
      });

      expect(response.data.original_filename).toBe("notes.pdf");
      expect(response.data).not.toHaveProperty("lecturer_id");
    });

    it("rejects a lecturer who does not own the material", async () => {
      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: "mat-1", lecturer_id: "owner-1" }],
      });

      await expect(
        controller.getMaterialById("mat-1", { id: "lecturer-2", role: "LECTURER" }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe("getMaterialChunks (OPT-D B4 / Spec 020)", () => {
    const matId = "22222222-2222-4222-8222-222222222222";
    const courseId = "11111111-1111-4111-8111-111111111111";

    it("returns ordered chunks and aggregated metrics for the course-owning lecturer", async () => {
      mockDb.query
        .mockResolvedValueOnce({
          rows: [{ id: matId, course_id: courseId, processing_status: "COMPLETED", lecturer_id: "lecturer-1" }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "33333333-3333-4333-8333-333333333331",
              chunk_index: 0,
              page_number: 1,
              token_count: 580,
              embedding_model: "gemini-embedding-001",
              chunk_text: "Chunk zero text",
              created_at: new Date("2026-12-06T03:00:00.000Z"),
            },
            {
              id: "33333333-3333-4333-8333-333333333332",
              chunk_index: 1,
              page_number: 3,
              token_count: 420,
              embedding_model: "gemini-embedding-001",
              chunk_text: "Chunk one text",
              created_at: new Date("2026-12-06T03:00:01.000Z"),
            },
          ],
        });

      const response = await controller.getMaterialChunks(matId, { id: "lecturer-1", role: "LECTURER" });
      expect(response.status).toBe("SUCCESS");
      expect(response.data).toEqual({
        materialId: matId,
        courseId,
        processingStatus: "COMPLETED",
        chunkCount: 2,
        pageCount: 3,
        totalTokens: 1000,
        embeddingModel: "gemini-embedding-001",
        chunks: [
          {
            id: "33333333-3333-4333-8333-333333333331",
            chunkIndex: 0,
            pageNumber: 1,
            tokenCount: 580,
            embeddingModel: "gemini-embedding-001",
            chunkText: "Chunk zero text",
            createdAt: "2026-12-06T03:00:00.000Z",
          },
          {
            id: "33333333-3333-4333-8333-333333333332",
            chunkIndex: 1,
            pageNumber: 3,
            tokenCount: 420,
            embeddingModel: "gemini-embedding-001",
            chunkText: "Chunk one text",
            createdAt: "2026-12-06T03:00:01.000Z",
          },
        ],
      });
    });

    it.each(["STUDENT", "ADMIN"])("rejects %s role from viewing material chunks with 403", async (role) => {
      await expect(controller.getMaterialChunks(matId, { id: "u-1", role })).rejects.toThrow(ForbiddenException);
      expect(mockDb.query).not.toHaveBeenCalled();
    });

    it("rejects a non-owning lecturer with 403 without querying document_chunks", async () => {
      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: matId, course_id: courseId, processing_status: "COMPLETED", lecturer_id: "owner-1" }],
      });

      await expect(controller.getMaterialChunks(matId, { id: "lecturer-2", role: "LECTURER" })).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockDb.query).toHaveBeenCalledTimes(1);
    });
  });

  describe("updateMaterial", () => {
    it("renames material metadata for its owner", async () => {
      mockDb.query
        .mockResolvedValueOnce({
          rows: [{ id: "mat-1", stored_object_key: "materials/course/mat-1/file.pdf", lecturer_id: "lecturer-1" }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: "mat-1", original_filename: "renamed.pdf" }],
        });

      const response = await controller.updateMaterial(
        "mat-1",
        { originalFilename: "renamed.pdf" },
        { id: "lecturer-1", role: "LECTURER" },
      );

      expect(response.data.original_filename).toBe("renamed.pdf");
      expect(mockDb.query).toHaveBeenLastCalledWith(expect.stringContaining("UPDATE teaching_materials"), [
        "renamed.pdf",
        "mat-1",
      ]);
      expect(mockMinio.putObject).not.toHaveBeenCalled();
    });

    it("does not update a material owned by another lecturer", async () => {
      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: "mat-1", lecturer_id: "owner-1" }],
      });

      await expect(
        controller.updateMaterial(
          "mat-1",
          { originalFilename: "renamed.pdf" },
          { id: "lecturer-2", role: "LECTURER" },
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(mockDb.query).toHaveBeenCalledTimes(1);
    });
  });

  describe("deleteMaterial", () => {
    it("deletes the stored object and metadata for its owner", async () => {
      mockDb.query
        .mockResolvedValueOnce({
          rows: [{ id: "mat-1", stored_object_key: "materials/course/mat-1/file.pdf", lecturer_id: "lecturer-1" }],
        })
        .mockResolvedValueOnce({ rows: [] });
      mockMinio.removeObject.mockResolvedValueOnce(undefined);

      const response = await controller.deleteMaterial("mat-1", {
        id: "lecturer-1",
        role: "LECTURER",
      });

      expect(response.status).toBe("SUCCESS");
      expect(mockMinio.removeObject).toHaveBeenCalledWith("materials/course/mat-1/file.pdf");
      expect(mockDb.query).toHaveBeenLastCalledWith(
        "DELETE FROM teaching_materials WHERE id = $1",
        ["mat-1"],
      );
    });

    it("does not delete a material owned by another lecturer", async () => {
      mockDb.query.mockResolvedValueOnce({
        rows: [{ id: "mat-1", stored_object_key: "materials/file.pdf", lecturer_id: "owner-1" }],
      });

      await expect(
        controller.deleteMaterial("mat-1", { id: "lecturer-2", role: "LECTURER" }),
      ).rejects.toThrow(ForbiddenException);
      expect(mockMinio.removeObject).not.toHaveBeenCalled();
      expect(mockDb.query).toHaveBeenCalledTimes(1);
    });
  });

  describe("HTTP boundary hardening: ParseUUIDPipe, Multer fileSize limit & magic-byte headers (BE-A03, Q19-2 -> A)", () => {
    it("returns 400 (never 500) on malformed UUID path params across all 5 material endpoints and aborts oversized streams with 400 '50MB'", async () => {
      const httpMod = await Test.createTestingModule({
        controllers: [MaterialController],
        providers: [
          MaterialService,
          { provide: DatabaseService, useValue: mockDb },
          { provide: MinioService, useValue: mockMinio },
          { provide: AiClientService, useValue: mockAiClient },
        ],
      })
        .overrideGuard(JwtAuthGuard)
        .useValue({
          canActivate: (ctx: any) => {
            ctx.switchToHttp().getRequest().user = { id: "lecturer-1", role: "LECTURER" };
            return true;
          },
        })
        .overrideGuard(RolesGuard)
        .useValue({ canActivate: () => true })
        .compile();

      const app = httpMod.createNestApplication();
      app.use((req: any, _res: any, next: any) => {
        req.user = { id: "lecturer-1", role: "LECTURER" };
        next();
      });
      app.setGlobalPrefix("api/v1");
      await app.init();

      const prevMax = process.env.MAX_UPLOAD_SIZE_MB;
      try {
        // 1. All 6 endpoints reject non-UUID path params with 400 Bad Request
        await request(app.getHttpServer()).get("/api/v1/courses/not-a-uuid/materials").expect(400);
        await request(app.getHttpServer())
          .post("/api/v1/courses/not-a-uuid/materials")
          .attach("file", Buffer.from("%PDF-1.4\ntest"), { filename: "a.pdf", contentType: "application/pdf" })
          .expect(400);
        await request(app.getHttpServer()).get("/api/v1/materials/not-a-uuid").expect(400);
        await request(app.getHttpServer()).get("/api/v1/materials/not-a-uuid/chunks").expect(400);
        await request(app.getHttpServer())
          .patch("/api/v1/materials/not-a-uuid")
          .send({ originalFilename: "ok.pdf" })
          .expect(400);
        await request(app.getHttpServer()).delete("/api/v1/materials/not-a-uuid").expect(400);
        expect(mockDb.query).not.toHaveBeenCalled();

        // 2. Spoofed PDF/DOCX binary headers rejected at Gateway with 400 before DB or MinIO
        const validCourseId = "11111111-1111-1111-1111-111111111111";
        await request(app.getHttpServer())
          .post(`/api/v1/courses/${validCourseId}/materials`)
          .attach("file", Buffer.from("MZ\x90\x00 fake exe"), { filename: "spoof.pdf", contentType: "application/pdf" })
          .expect(400);
        await request(app.getHttpServer())
          .post(`/api/v1/courses/${validCourseId}/materials`)
          .attach("file", Buffer.from("plain text not zip"), {
            filename: "spoof.docx",
            contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          })
          .expect(400);
        expect(mockMinio.putObject).not.toHaveBeenCalled();
        expect(mockDb.query).not.toHaveBeenCalled();

        // 2b. Exact boundary upload (100% of MAX_UPLOAD_SIZE_MB) MUST succeed (F-01)
        process.env.MAX_UPLOAD_SIZE_MB = "1";
        const exact1Mb = Buffer.alloc(1024 * 1024, 0x20);
        Buffer.from("%PDF-1.4\n").copy(exact1Mb, 0);
        mockDb.query
          .mockResolvedValueOnce({ rows: [{ id: validCourseId, lecturer_id: "lecturer-1" }] })
          .mockResolvedValueOnce({
            rows: [{ id: "mat-exact-1mb", original_filename: "exact-1mb.pdf", processing_status: "PENDING" }],
          })
          .mockResolvedValueOnce({
            rows: [
              {
                id: "mat-exact-1mb",
                original_filename: "exact-1mb.pdf",
                processing_status: "COMPLETED",
                chunk_count: 1,
              },
            ],
          });
        mockMinio.putObject.mockResolvedValueOnce(undefined);
        mockAiClient.processMaterial.mockResolvedValueOnce({
          status: "COMPLETED",
          material_id: "mat-exact-1mb",
          chunk_count: 1,
        });
        const exactRes = await request(app.getHttpServer())
          .post(`/api/v1/courses/${validCourseId}/materials`)
          .attach("file", exact1Mb, { filename: "exact-1mb.pdf", contentType: "application/pdf" })
          .expect(201);
        expect(exactRes.body.status).toBe("SUCCESS");
        expect(exactRes.body.data.processing_status).toBe("COMPLETED");
        expect(mockMinio.putObject).toHaveBeenCalledTimes(1);

        // Reset spy counts before over-limit check
        jest.clearAllMocks();

        // 3. Multer stream limit aborts oversized payload at boundary and maps PayloadTooLargeException -> 400 with MB message
        process.env.MAX_UPLOAD_SIZE_MB = "1"; // 1 MB test limit for fast in-memory check
        const over1Mb = Buffer.alloc(1024 * 1024 + 1, 0x20);
        Buffer.from("%PDF-1.4\n").copy(over1Mb, 0);
        const overRes = await request(app.getHttpServer())
          .post(`/api/v1/courses/${validCourseId}/materials`)
          .attach("file", over1Mb, { filename: "big.pdf", contentType: "application/pdf" })
          .expect(400);
        expect(JSON.stringify(overRes.body)).toContain("1MB");
        expect(mockMinio.putObject).not.toHaveBeenCalled();
      } finally {
        if (prevMax === undefined) {
          delete process.env.MAX_UPLOAD_SIZE_MB;
        } else {
          process.env.MAX_UPLOAD_SIZE_MB = prevMax;
        }
        await app.close();
      }
    });
  });
});
