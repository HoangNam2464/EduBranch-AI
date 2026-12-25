import "reflect-metadata";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateCourseDto } from "./create-course.dto";
import { UpdateCourseDto } from "./update-course.dto";

describe("CreateCourseDto & UpdateCourseDto (Spec 022 B1 — mandatory trimmed courseCode)", () => {
  describe("CreateCourseDto", () => {
    it("accepts valid course payload and trims surrounding whitespace on name and courseCode", async () => {
      const dto = plainToInstance(CreateCourseDto, {
        name: "  Pháp luật Kinh doanh Quốc tế  ",
        courseCode: "  LAW-204  ",
        description: "Học phần tình huống bậc đại học",
      });
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
      expect(dto.name).toBe("Pháp luật Kinh doanh Quốc tế");
      expect(dto.courseCode).toBe("LAW-204");
    });

    it("rejects missing, empty, or whitespace-only courseCode", async () => {
      for (const badCode of [undefined, null, "", "   ", "\t\n"]) {
        const dto = plainToInstance(CreateCourseDto, {
          name: "Quản trị Rủi ro",
          courseCode: badCode,
        });
        const errors = await validate(dto);
        expect(errors.map((e) => e.property)).toContain("courseCode");
      }
    });

    it("accepts 32-character courseCode and rejects > 32 characters", async () => {
      const okDto = plainToInstance(CreateCourseDto, {
        name: "Kinh tế Lượng",
        courseCode: "C".repeat(32),
      });
      expect(await validate(okDto)).toHaveLength(0);

      const longDto = plainToInstance(CreateCourseDto, {
        name: "Kinh tế Lượng",
        courseCode: "C".repeat(33),
      });
      const errors = await validate(longDto);
      expect(errors.map((e) => e.property)).toContain("courseCode");
    });

    it("rejects whitespace-only name after trim", async () => {
      const dto = plainToInstance(CreateCourseDto, {
        name: "   ",
        courseCode: "ECN101",
      });
      const errors = await validate(dto);
      expect(errors.map((e) => e.property)).toContain("name");
    });
  });

  describe("UpdateCourseDto", () => {
    it("requires non-empty trimmed courseCode on every save even when name/description are omitted", async () => {
      const missingDto = plainToInstance(UpdateCourseDto, {
        name: "Tên mới hợp lệ",
      });
      const missingErrors = await validate(missingDto);
      expect(missingErrors.map((e) => e.property)).toContain("courseCode");

      const whitespaceDto = plainToInstance(UpdateCourseDto, {
        name: "Tên mới hợp lệ",
        courseCode: "    ",
      });
      const wsErrors = await validate(whitespaceDto);
      expect(wsErrors.map((e) => e.property)).toContain("courseCode");

      const validCodeOnlyDto = plainToInstance(UpdateCourseDto, {
        courseCode: "  FIN-302 ",
      });
      const validErrors = await validate(validCodeOnlyDto);
      expect(validErrors).toHaveLength(0);
      expect(validCodeOnlyDto.courseCode).toBe("FIN-302");
    });

    it("rejects courseCode longer than 32 characters and short/blank name when name is supplied", async () => {
      const tooLong = plainToInstance(UpdateCourseDto, {
        name: "Tài chính doanh nghiệp",
        courseCode: "X".repeat(33),
      });
      expect((await validate(tooLong)).map((e) => e.property)).toContain("courseCode");

      const blankName = plainToInstance(UpdateCourseDto, {
        name: " A ",
        courseCode: "FIN-302",
      });
      expect((await validate(blankName)).map((e) => e.property)).toContain("name");
    });
  });
});

describe.each([CreateCourseDto, UpdateCourseDto])("course section validation", (Dto) => {
  const base = { name: "Course", courseCode: "IS 301", academicYear: 2026 };
  it("normalizes the section while preserving separators", async () => {
    const dto = plainToInstance(Dto, { ...base, sectionCode: " a-01 ", semester: 3 });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.sectionCode).toBe("A-01");
  });

  it("rejects invalid codes and semesters", async () => {
    const dto = plainToInstance(Dto, { ...base, sectionCode: "A 01", semester: 4 });
    expect((await validate(dto)).map((e) => e.property)).toEqual(
      expect.arrayContaining(["sectionCode", "semester"]),
    );
  });
});
