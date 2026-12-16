import * as fs from "fs";
import * as path from "path";
import {
  API,
  AI_SERVICE_BASE_URL,
  DOCX,
  FIXTURES,
  MB,
  PDF,
  call,
  cleanupDatabaseEntities,
  form,
  getOrCreateTestUser,
  createTestSubject,
  listMinioObjects,
  live,
  objectExists,
  t,
  teardownQaLive,
  TestUser,
} from "./helpers/qa-live";

describe("QA-003 Material Upload Validation, File Types & Size Bounds", () => {
  let userA: TestUser;
  let courseA: string;
  const createdMaterialIds: string[] = [];
  const createdCourseIds: string[] = [];
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    if (!live) return;
    const h = await fetch(`${API}/health`);
    if (h.status >= 500) throw new Error(`API ${API}/health -> ${h.status}`);

    userA = await getOrCreateTestUser("lecA");
    createdUserIds.push(userA.id);

    const c = await call("POST", "/courses", userA.token, {
      name: `QA-003 Course ${Date.now()}`,
      courseCode: await createTestSubject("UPL"),
    });
    if (c.status !== 201) throw new Error(`Failed to create test course: ${c.status} ${c.text}`);
    courseA = c.body.data.id;
    createdCourseIds.push(courseA);
  }, 180000);

  afterAll(async () => {
    if (!live) return;
    for (const id of createdMaterialIds) {
      await call("DELETE", `/materials/${id}`, userA.token).catch(() => undefined);
    }
    await cleanupDatabaseEntities(createdCourseIds, createdUserIds);
    await teardownQaLive();
  });

  t("QA-003 AC-1: valid PDF upload is accepted, stored in MinIO with matching metadata", async () => {
    const fileBytes = fs.readFileSync(path.join(FIXTURES, "sample.pdf"));
    const r = await call("POST", `/courses/${courseA}/materials`, userA.token, form("qa-sample.pdf", fileBytes, PDF));

    expect(r.status).toBe(201);
    const mat = r.body.data;
    expect(mat?.id).toBeDefined();
    createdMaterialIds.push(mat.id);

    expect(mat.original_filename).toBe("qa-sample.pdf");
    expect(mat.mime_type).toBe(PDF);
    expect(Number(mat.size_bytes)).toBe(fileBytes.length);
    expect(mat.course_id).toBe(courseA);
    expect(mat.stored_object_key).toBeDefined();

    const exists = await objectExists(mat.stored_object_key);
    expect(exists).toBe(true);
  });

  t("QA-003 AC-1: valid DOCX upload is accepted, stored in MinIO with matching metadata", async () => {
    const fileBytes = fs.readFileSync(path.join(FIXTURES, "sample.docx"));
    const r = await call("POST", `/courses/${courseA}/materials`, userA.token, form("qa-sample.docx", fileBytes, DOCX));

    expect(r.status).toBe(201);
    const mat = r.body.data;
    expect(mat?.id).toBeDefined();
    createdMaterialIds.push(mat.id);

    expect(mat.original_filename).toBe("qa-sample.docx");
    expect(mat.mime_type).toBe(DOCX);
    expect(Number(mat.size_bytes)).toBe(fileBytes.length);
    expect(mat.course_id).toBe(courseA);
    expect(mat.stored_object_key).toBeDefined();

    const exists = await objectExists(mat.stored_object_key);
    expect(exists).toBe(true);
  });

  t("QA-003 AC-2: unsupported MIME types are rejected with 400 and nothing is stored", async () => {
    const prefix = `materials/${courseA}`;
    const minioBefore = await listMinioObjects(prefix);
    const listBefore = (await call("GET", `/courses/${courseA}/materials`, userA.token)).body.data.length;

    const testCases = [
      ["list.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
      ["notes.txt", "text/plain"],
      ["run.exe", "application/x-msdownload"],
      ["img.png", "image/png"],
    ];

    for (const [name, type] of testCases) {
      const r = await call(
        "POST",
        `/courses/${courseA}/materials`,
        userA.token,
        form(name, Buffer.from("unsupported file content"), type)
      );
      expect(r.status).toBe(400);
      expect(r.text).toMatch(/Unsupported file type/);
    }

    const listAfter = (await call("GET", `/courses/${courseA}/materials`, userA.token)).body.data.length;
    const minioAfter = await listMinioObjects(prefix);

    expect(listAfter).toBe(listBefore);
    expect(minioAfter.length).toBe(minioBefore.length);
  });

  t("QA-003 AC-2: spoofed MIME type (executable declared as application/pdf) is rejected at Gateway with 400 and nothing is stored (Q19-2 -> A)", async () => {
    const prefix = `materials/${courseA}`;
    const minioBefore = await listMinioObjects(prefix);
    const listBefore = (await call("GET", `/courses/${courseA}/materials`, userA.token)).body.data.length;

    const r = await call(
      "POST",
      `/courses/${courseA}/materials`,
      userA.token,
      form("spoofed.pdf", Buffer.from("MZ\x90\x00 fake binary executable header not pdf"), PDF)
    );

    expect(r.status).toBe(400);
    expect(r.text).toMatch(/signature|header/i);

    const listAfter = (await call("GET", `/courses/${courseA}/materials`, userA.token)).body.data.length;
    const minioAfter = await listMinioObjects(prefix);
    expect(listAfter).toBe(listBefore);
    expect(minioAfter.length).toBe(minioBefore.length);
  });

  t("QA-003 AC-2: file exceeding 50 MB bound is rejected with 400 and nothing is stored", async () => {
    const prefix = `materials/${courseA}`;
    const minioBefore = await listMinioObjects(prefix);
    const listBefore = (await call("GET", `/courses/${courseA}/materials`, userA.token)).body.data.length;

    const r = await call(
      "POST",
      `/courses/${courseA}/materials`,
      userA.token,
      form("oversized.pdf", Buffer.alloc(50 * MB + 1, 0x20), PDF)
    );

    expect(r.status).toBe(400);
    expect(r.text).toMatch(/50MB/);

    const listAfter = (await call("GET", `/courses/${courseA}/materials`, userA.token)).body.data.length;
    const minioAfter = await listMinioObjects(prefix);

    expect(listAfter).toBe(listBefore);
    expect(minioAfter.length).toBe(minioBefore.length);
  }, 180000);

  t("QA-003 AC-2: boundary file of exactly 50 MB with valid %PDF- signature passes upload size & header check (Q19-2 -> A)", async () => {
    const exact50MbPdf = Buffer.alloc(50 * MB, 0x20);
    Buffer.from("%PDF-1.4\n").copy(exact50MbPdf, 0);
    const r = await call(
      "POST",
      `/courses/${courseA}/materials`,
      userA.token,
      form("exact50mb.pdf", exact50MbPdf, PDF)
    );

    expect(r.status).toBe(201);
    createdMaterialIds.push(r.body.data.id);
    expect(Number(r.body.data.size_bytes)).toBe(50 * MB);
    expect(["PENDING", "PROCESSING", "FAILED"]).toContain(r.body.data.processing_status);
  }, 180000);

  t("QA-003 AC-2: request without a file payload is rejected with 400", async () => {
    const r = await call("POST", `/courses/${courseA}/materials`, userA.token, new FormData());
    expect(r.status).toBe(400);
    expect(r.text).toMatch(/No file provided/);
  });

  const aiDownLive = live && process.env.QA_AI_DOWN === "1";
  const aiDownSkipReason = !aiDownLive
    ? " [SKIPPED: QA_AI_DOWN=1 unset; requires operator to stop ai-service container]"
    : "";
  (aiDownLive ? t : it.skip)(
    `QA-003 AC-3: when AI service is unreachable, upload completes safely and material transitions to FAILED with processing_error${aiDownSkipReason}`,
    async () => {
      let aiReachable = false;
      let reachStatus = "";
      try {
        const hRes = await fetch(`${AI_SERVICE_BASE_URL}/health`, { signal: AbortSignal.timeout(2000) });
        aiReachable = true;
        reachStatus = `HTTP ${hRes.status}`;
      } catch {
        aiReachable = false;
      }
      if (aiReachable) {
        throw new Error(
          `QA_AI_DOWN=1 was specified, but AI service is reachable at ${AI_SERVICE_BASE_URL}/health (${reachStatus}). The operator must stop the AI service container before running this test.`
        );
      }

      const fileBytes = fs.readFileSync(path.join(FIXTURES, "sample.pdf"));
      const r = await call("POST", `/courses/${courseA}/materials`, userA.token, form("outage-test.pdf", fileBytes, PDF));

      expect(r.status).toBe(201);
      const mat = r.body.data;
      createdMaterialIds.push(mat.id);

      expect(mat.processing_status).toBe("FAILED");
      expect(mat.processing_error).toBe("INGESTION_UNAVAILABLE");
      expect(mat.chunk_count ?? 0).toBe(0);
    }
  );

  const hasEmbeddingKey = process.env.QA_EMBEDDINGS === "1";
  (live && !hasEmbeddingKey ? t : it.skip)(
    `extra: FND §6 ingestion failure reports FAILED with non-empty error and zero chunks${hasEmbeddingKey ? " [SKIPPED: QA_EMBEDDINGS=1 is set; materials complete ingestion rather than failing]" : ""}`,
    async () => {
      const fileBytes = fs.readFileSync(path.join(FIXTURES, "sample.pdf"));
      const upRes = await call(
        "POST",
        `/courses/${courseA}/materials`,
        userA.token,
        form("seeded-fail.pdf", fileBytes, PDF)
      );
      expect(upRes.status).toBe(201);
      const seededMatId = upRes.body.data.id;
      createdMaterialIds.push(seededMatId);

      let seededMat: any;
      const start = Date.now();
      while (Date.now() - start < 30000) {
        const getRes = await call("GET", `/materials/${seededMatId}`, userA.token);
        if (
          getRes.status === 200 &&
          getRes.body.data.processing_status !== "PENDING" &&
          getRes.body.data.processing_status !== "PROCESSING"
        ) {
          seededMat = getRes.body.data;
          break;
        }
        await new Promise((r) => setTimeout(r, 1000));
      }

      expect(seededMat).toBeDefined();
      expect(seededMat.processing_status).toBe("FAILED");
      expect(seededMat.processing_error).toBeTruthy();
      expect(seededMat.chunk_count ?? 0).toBe(0);
    }
  );
});
