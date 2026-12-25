import { BadRequestException, NotFoundException } from "@nestjs/common";
import { UserService } from "./user.service";

const row = {
  id: "u-1",
  email: "a@uni.edu.vn",
  full_name: "Nguyen Van A",
  role: "STUDENT",
  created_at: new Date("2026-11-01T00:00:00Z"),
  preferred_language: "vi",
  student_code: "22IT108",
  department: "computerScience",
  lecturer_verification_status: "NOT_APPLICABLE",
  password_hash: "$2b$should-never-leak",
};

describe("UserService (BE-031, spec 007 + Spec 021 A5)", () => {
  it("returns profile with language, studentCode, department, and never leaks password hash (AC-P1, A5)", async () => {
    const db = { query: jest.fn().mockResolvedValue({ rows: [row] }) };
    const profile = await new UserService(db as any).getProfile("u-1");
    expect(profile).toEqual({
      id: "u-1",
      email: "a@uni.edu.vn",
      fullName: "Nguyen Van A",
      role: "STUDENT",
      createdAt: row.created_at,
      language: "vi",
      studentCode: "22IT108",
      department: "computerScience",
      lecturerVerificationStatus: "NOT_APPLICABLE",
    });
    expect(JSON.stringify(profile)).not.toContain("should-never-leak");
  });

  it("updates only the token owner's row including studentCode & department (AC-P2, AC-P4, A5)", async () => {
    const db = {
      query: jest.fn().mockResolvedValue({
        rows: [{ ...row, full_name: "B", preferred_language: "en", student_code: "22IT999" }],
      }),
    };
    const profile = await new UserService(db as any).updateProfile("u-1", {
      fullName: "B",
      language: "en",
      studentCode: "22IT999",
    });
    const [sql, params] = db.query.mock.calls[0];
    expect(sql).toContain("WHERE id = $1");
    expect(params).toEqual(["u-1", "B", "en", "22IT999", null]);
    expect(profile.fullName).toBe("B");
    expect(profile.language).toBe("en");
    expect(profile.studentCode).toBe("22IT999");
  });

  it("keeps the other fields when only one field is sent", async () => {
    const db = { query: jest.fn().mockResolvedValue({ rows: [row] }) };
    await new UserService(db as any).updateProfile("u-1", { department: "law" });
    expect(db.query.mock.calls[0][1]).toEqual(["u-1", null, null, null, "law"]);
  });

  it("rejects an empty update (AC-P3)", async () => {
    const db = { query: jest.fn() };
    await expect(new UserService(db as any).updateProfile("u-1", {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(db.query).not.toHaveBeenCalled();
  });

  it("404 when the user no longer exists", async () => {
    const db = { query: jest.fn().mockResolvedValue({ rows: [] }) };
    await expect(new UserService(db as any).updateProfile("u-x", { fullName: "Abc" })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
