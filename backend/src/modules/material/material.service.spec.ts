import { Test, TestingModule } from "@nestjs/testing";
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { MaterialService, hasValidMaterialSignature } from "./material.service";
import { DatabaseService } from "../../common/database/database.service";
import { MinioService } from "../../common/minio/minio.service";
import { AiClientService } from "../../common/ai-client/ai-client.service";

describe("MaterialService.uploadMaterial — archived course (C1-B)", () => {
  let service: MaterialService;

  const mockDbService = { query: jest.fn() };
  const mockMinio = {
    putObject: jest.fn(),
    getObjectStream: jest.fn(),
    removeObject: jest.fn(),
    generateSecureObjectKey: jest.fn(),
  };
  const mockAiClient = { processMaterial: jest.fn() };

  const pdf = {
    originalname: "giao-trinh.pdf",
    mimetype: "application/pdf",
    size: 1024,
    buffer: Buffer.from("%PDF-1.4"),
  } as Express.Multer.File;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MaterialService,
        { provide: DatabaseService, useValue: mockDbService },
        { provide: MinioService, useValue: mockMinio },
        { provide: AiClientService, useValue: mockAiClient },
      ],
    }).compile();

    service = module.get<MaterialService>(MaterialService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("acknowledges saved files before AI finishes and persists completion", async () => {
    mockDbService.query
      .mockResolvedValueOnce({ rows: [{ lecturer_id: "owner", is_active: true }] })
      .mockResolvedValueOnce({ rows: [{ processing_status: "PENDING" }] })
      .mockResolvedValueOnce({ rows: [{ processing_status: "COMPLETED" }] });
    let finish!: (result: { chunk_count: number }) => void;
    mockAiClient.processMaterial.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const result = await service.uploadMaterial("course-1", pdf, "owner", true);
    expect(result.processing_status).toBe("PENDING");
    expect(mockMinio.putObject).toHaveBeenCalledTimes(1);
    expect(mockDbService.query).toHaveBeenCalledTimes(2);
    finish({ chunk_count: 5 });
    await new Promise(resolve => setImmediate(resolve));
    expect(mockDbService.query.mock.calls[2][1][0]).toBe(5);
  });

  it("reads a pending original only after confirming course ownership", async () => {
    const row = { lecturer_id: "owner", mime_type: pdf.mimetype, stored_object_key: "original", processing_status: "PENDING" };
    mockDbService.query.mockResolvedValueOnce({ rows: [row] }).mockResolvedValueOnce({ rows: [row] });
    await expect(service.getOriginalFile("material", "other")).rejects.toThrow(ForbiddenException);
    expect(mockMinio.getObjectStream).not.toHaveBeenCalled();
    mockMinio.getObjectStream.mockResolvedValueOnce(pdf.buffer);
    await expect(service.getOriginalFile("material", "owner")).resolves.toEqual({ mime: pdf.mimetype, stream: pdf.buffer });
    expect(mockMinio.getObjectStream).toHaveBeenCalledWith("original");
  });

  it("rejects an upload to the owner's archived course with 409 and stores nothing", async () => {
    mockDbService.query.mockResolvedValueOnce({
      rows: [{ id: "course-1", lecturer_id: "lecturer-1", is_active: false }],
    });

    await expect(service.uploadMaterial("course-1", pdf, "lecturer-1")).rejects.toThrow(
      new ConflictException("Course is archived"),
    );
    expect(mockDbService.query).toHaveBeenCalledTimes(1);
    expect(mockDbService.query.mock.calls[0][0]).toContain("is_active");
    expect(mockMinio.generateSecureObjectKey).not.toHaveBeenCalled();
    expect(mockMinio.putObject).not.toHaveBeenCalled();
    expect(mockAiClient.processMaterial).not.toHaveBeenCalled();
  });

  it("rolls back the stored object when the course is archived between the check and the insert", async () => {
    mockMinio.generateSecureObjectKey.mockReturnValueOnce("materials/course-1/k/giao-trinh.pdf");
    mockDbService.query
      .mockResolvedValueOnce({ rows: [{ id: "course-1", lecturer_id: "lecturer-1", is_active: true }] })
      .mockResolvedValueOnce({ rows: [] });

    await expect(service.uploadMaterial("course-1", pdf, "lecturer-1")).rejects.toThrow(
      new ConflictException("Course is archived"),
    );
    expect(mockDbService.query.mock.calls[1][0]).toContain("FROM courses WHERE id = $6 AND is_active = TRUE");
    expect(mockMinio.removeObject).toHaveBeenCalledWith("materials/course-1/k/giao-trinh.pdf");
    expect(mockAiClient.processMaterial).not.toHaveBeenCalled();
  });

  it("answers 403, not 409, when another lecturer uploads to an archived course", async () => {
    mockDbService.query.mockResolvedValueOnce({
      rows: [{ id: "course-1", lecturer_id: "lecturer-owner-A", is_active: false }],
    });

    await expect(service.uploadMaterial("course-1", pdf, "lecturer-B")).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("resets chunk_count = 0 and removes document_chunks atomically when AI ingestion throws (QA-005 / Option 1)", async () => {
    mockMinio.generateSecureObjectKey.mockReturnValueOnce("materials/course-1/k/giao-trinh.pdf");
    mockDbService.query
      .mockResolvedValueOnce({ rows: [{ id: "course-1", lecturer_id: "lecturer-1", is_active: true }] })
      .mockResolvedValueOnce({ rows: [{ id: "mat-fail-1", processing_status: "PENDING" }] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: "mat-fail-1",
            processing_status: "FAILED",
            chunk_count: 0,
            processing_error: "AI service unavailable",
          },
        ],
      });
    mockMinio.putObject.mockResolvedValueOnce(undefined);
    mockAiClient.processMaterial.mockRejectedValueOnce(new Error("AI service unavailable"));

    const result = await service.uploadMaterial("course-1", pdf, "lecturer-1");

    expect(result).toMatchObject({
      id: "mat-fail-1",
      processing_status: "FAILED",
      chunk_count: 0,
      processing_error: "AI service unavailable",
    });
    const failedQuery = mockDbService.query.mock.calls[2][0] as string;
    const failedParams = mockDbService.query.mock.calls[2][1] as unknown[];
    expect(failedQuery).toContain("DELETE FROM document_chunks");
    expect(failedQuery).toContain("processing_status = 'FAILED'");
    expect(failedQuery).toContain("chunk_count = 0");
    expect(failedParams[0]).toBe("INGESTION_UNAVAILABLE");
    expect(typeof failedParams[1]).toBe("string");
  });

  it("validates PDF (%PDF-) and DOCX (PK\\x03\\x04) magic bytes at Gateway while letting structurally corrupt body fail cleanly at parser (Q19-2 -> A)", async () => {
    expect(hasValidMaterialSignature("application/pdf", Buffer.from("%PDF-1.7\nbody"))).toBe(true);
    expect(hasValidMaterialSignature("application/pdf", Buffer.from("MZ\x90\x00exe"))).toBe(false);
    expect(
      hasValidMaterialSignature(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]),
      ),
    ).toBe(true);
    expect(
      hasValidMaterialSignature(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        Buffer.from("PK\x05\x06empty"),
      ),
    ).toBe(false);

    const spoofedPdf = {
      originalname: "spoofed.pdf",
      mimetype: "application/pdf",
      size: 32,
      buffer: Buffer.from("MZ\x90\x00 not a pdf at all"),
    } as Express.Multer.File;

    await expect(service.uploadMaterial("course-1", spoofedPdf, "lecturer-1")).rejects.toThrow(
      BadRequestException,
    );
    expect(mockDbService.query).not.toHaveBeenCalled();
    expect(mockMinio.putObject).not.toHaveBeenCalled();
  });

  describe("getMaterialChunks (OPT-D B4 / Spec 020)", () => {
    const materialId = "22222222-2222-4222-8222-222222222222";
    const courseId = "11111111-1111-4111-8111-111111111111";

    it("returns ordered PDF chunks with pageCount, totalTokens, and embeddingModel for the course owner", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: materialId, course_id: courseId, processing_status: "COMPLETED", lecturer_id: "lecturer-1" }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "c-0",
              chunk_index: 0,
              page_number: 1,
              token_count: 590,
              embedding_model: "gemini-embedding-001",
              chunk_text: "First academic chunk",
              created_at: new Date("2026-12-06T01:00:00.000Z"),
            },
            {
              id: "c-1",
              chunk_index: 1,
              page_number: 4,
              token_count: 510,
              embedding_model: "gemini-embedding-001",
              chunk_text: "Second academic chunk",
              created_at: "2026-12-06T01:00:02.000Z",
            },
          ],
        });

      const res = await service.getMaterialChunks(materialId, "lecturer-1");
      expect(res).toEqual({
        materialId,
        courseId,
        processingStatus: "COMPLETED",
        chunkCount: 2,
        pageCount: 4,
        totalTokens: 1100,
        embeddingModel: "gemini-embedding-001",
        chunks: [
          {
            id: "c-0",
            chunkIndex: 0,
            pageNumber: 1,
            tokenCount: 590,
            embeddingModel: "gemini-embedding-001",
            chunkText: "First academic chunk",
            createdAt: "2026-12-06T01:00:00.000Z",
          },
          {
            id: "c-1",
            chunkIndex: 1,
            pageNumber: 4,
            tokenCount: 510,
            embeddingModel: "gemini-embedding-001",
            chunkText: "Second academic chunk",
            createdAt: "2026-12-06T01:00:02.000Z",
          },
        ],
      });
      expect(mockDbService.query.mock.calls[1][0]).toContain("ORDER BY chunk_index ASC");
      expect(mockDbService.query.mock.calls[1][1]).toEqual([materialId, courseId]);
    });

    it("returns pageCount: null when DOCX chunks have null page_number", async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: materialId, course_id: courseId, processing_status: "COMPLETED", lecturer_id: "lecturer-1" }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "c-docx-0",
              chunk_index: 0,
              page_number: null,
              token_count: 450,
              embedding_model: "text-embedding-3-small",
              chunk_text: "DOCX section without page numbers",
              created_at: "2026-12-06T02:00:00.000Z",
            },
          ],
        });

      const res = await service.getMaterialChunks(materialId, "lecturer-1");
      expect(res.pageCount).toBeNull();
      expect(res.totalTokens).toBe(450);
      expect(res.embeddingModel).toBe("text-embedding-3-small");
      expect(res.chunks[0].pageNumber).toBeNull();
    });

    it.each(["PENDING", "PROCESSING", "FAILED"] as const)(
      "returns empty chunks summary with null pageCount and embeddingModel when status is %s",
      async (status) => {
        mockDbService.query
          .mockResolvedValueOnce({
            rows: [{ id: materialId, course_id: courseId, processing_status: status, lecturer_id: "lecturer-1" }],
          })
          .mockResolvedValueOnce({ rows: [] });

        const res = await service.getMaterialChunks(materialId, "lecturer-1");
        expect(res).toEqual({
          materialId,
          courseId,
          processingStatus: status,
          chunkCount: 0,
          pageCount: null,
          totalTokens: 0,
          embeddingModel: null,
          chunks: [],
        });
      },
    );

    it("throws 403 ForbiddenException when requester does not own the course", async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: materialId, course_id: courseId, processing_status: "COMPLETED", lecturer_id: "owner-1" }],
      });

      await expect(service.getMaterialChunks(materialId, "intruder-lecturer")).rejects.toThrow(ForbiddenException);
      expect(mockDbService.query).toHaveBeenCalledTimes(1);
    });

    it("throws 404 NotFoundException when material does not exist", async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [] });

      await expect(service.getMaterialChunks(materialId, "lecturer-1")).rejects.toThrow(NotFoundException);
      expect(mockDbService.query).toHaveBeenCalledTimes(1);
    });
  });

  describe("getMaterialsByCourse extraction metadata (PX-C)", () => {
    it("folds extracted_pages and extracted_chars subqueries into getMaterialsByCourse SELECT", async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: "course-1", lecturer_id: "lecturer-1" }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: "mat-1",
              original_filename: "syllabus.pdf",
              processing_status: "COMPLETED",
              chunk_count: 3,
              extracted_pages: 5,
              extracted_chars: 7420,
            },
          ],
        });

      const res = await service.getMaterialsByCourse("course-1", "lecturer-1");
      expect(res).toHaveLength(1);
      expect(res[0]).toMatchObject({
        id: "mat-1",
        extracted_pages: 5,
        extracted_chars: 7420,
      });
      const sql = mockDbService.query.mock.calls[1][0] as string;
      expect(sql).toContain("AS extracted_pages");
      expect(sql).toContain("AS extracted_chars");
    });
  });
});
