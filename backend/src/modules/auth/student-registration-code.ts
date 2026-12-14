import { BadRequestException, ConflictException } from "@nestjs/common";
import type { DatabaseService } from "../../common/database/database.service";

export const STUDENT_CODE_PATTERN = /^[0-9]{11}$/;

export function registrationStudentCode(role: string, raw?: string): string | null {
  if (role !== "STUDENT") return null;
  const code = raw?.trim();
  if (!code || !STUDENT_CODE_PATTERN.test(code)) {
    throw new BadRequestException({ code: "INVALID_STUDENT_CODE", message: "Student ID must contain exactly 11 digits" });
  }
  return code;
}

export async function ensureStudentCodeAvailable(
  db: { query: DatabaseService["query"] },
  code: string | null,
): Promise<void> {
  if (!code) return;
  await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", ["registration:student-code:" + code]);
  const existing = await db.query("SELECT id FROM users WHERE role = 'STUDENT' AND student_code = $1 LIMIT 1", [code]);
  if (existing.rows.length) {
    throw new ConflictException({ code: "STUDENT_CODE_TAKEN", message: "Student ID is already in use" });
  }
}
