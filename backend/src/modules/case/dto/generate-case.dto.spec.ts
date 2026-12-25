import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { GenerateCaseDto } from "./generate-case.dto";

const COURSE = "00000000-0000-4000-8000-0000000000c1";
const MAT = "00000000-0000-4000-8000-0000000000a1";
const VALID_KEY = "studio-gen-12345678";

async function errorsFor(body: unknown) {
  return validate(plainToInstance(GenerateCaseDto, body), { whitelist: true, forbidNonWhitelisted: true });
}
const props = async (body: unknown) => (await errorsFor(body)).map((e) => e.property);

describe("GenerateCaseDto (BE-015, DEC-01 -> A, Spec 020 REVIEW_STUDY & Idempotency)", () => {
  it("accepts the minimal body the frontend sends (defaults to BRANCHING_STUDY)", async () => {
    expect(await errorsFor({ courseId: COURSE, materialIds: [MAT] })).toHaveLength(0);
  });

  it("accepts both BRANCHING_STUDY and REVIEW_STUDY modes and valid bounds", async () => {
    for (const learningMode of ["BRANCHING_STUDY", "REVIEW_STUDY"] as const) {
      for (const numNodes of [2, 6, 10]) {
        expect(
          await errorsFor({
            courseId: COURSE,
            learningMode,
            materialIds: [MAT],
            topicHint: "Supply chain JIT trade-offs",
            numNodes,
            idempotencyKey: VALID_KEY,
          }),
        ).toHaveLength(0);
      }
    }
  });

  it("rejects invalid learningMode values", async () => {
    expect(await props({ courseId: COURSE, materialIds: [MAT], learningMode: "MANUAL" })).toEqual(["learningMode"]);
  });

  it("rejects a course id that is not a UUID", async () => {
    expect(await props({ courseId: "c1", materialIds: [MAT] })).toEqual(["courseId"]);
    expect(await props({ materialIds: [MAT] })).toEqual(["courseId"]);
  });

  it("rejects missing, null, empty, non-array or non-UUID material ids", async () => {
    for (const materialIds of [undefined, null, [], MAT, ["m1"], [MAT, "x"]]) {
      expect(await props({ courseId: COURSE, materialIds })).toEqual(["materialIds"]);
    }
  });

  it("rejects numNodes outside 2-10, fractions and strings", async () => {
    for (const numNodes of [1, 11, 0, -3, 2.5, "4"]) {
      expect(await props({ courseId: COURSE, materialIds: [MAT], numNodes })).toEqual(["numNodes"]);
    }
  });

  it("enforces idempotencyKey length 8..128 and topicHint <= 500 and rejects unknown fields", async () => {
    expect(await props({ courseId: COURSE, materialIds: [MAT], topicHint: 5 })).toEqual(["topicHint"]);
    expect(await props({ courseId: COURSE, materialIds: [MAT], topicHint: "x".repeat(501) })).toEqual(["topicHint"]);
    expect(await props({ courseId: COURSE, materialIds: [MAT], idempotencyKey: "short77" })).toEqual(["idempotencyKey"]);
    expect(await props({ courseId: COURSE, materialIds: [MAT], idempotencyKey: "x".repeat(129) })).toEqual([
      "idempotencyKey",
    ]);
    expect(await props({ courseId: COURSE, materialIds: [MAT], idempotencyKey: {} })).toEqual(["idempotencyKey"]);
    expect(await props({ courseId: COURSE, materialIds: [MAT], status: "PUBLISHED" })).toEqual(["status"]);
  });
});
