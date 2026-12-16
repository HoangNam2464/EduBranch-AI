import { BadRequestException, ConflictException } from "@nestjs/common";

export function handleOfferingConflict(error: unknown): never {
  const pg = error as { code?: string; constraint?: string } | null;
  if (pg?.code === "23514" && pg.constraint === "courses_offering_complete") {
    throw new BadRequestException("Section, semester and academic year must be supplied together");
  }
  if (pg?.code === "23505" && pg.constraint === "courses_active_offering_uq") {
    throw new ConflictException({
      statusCode: 409,
      code: "COURSE_OFFERING_EXISTS",
      message: "An active course already exists for this section, semester and academic year.",
    });
  }
  throw error;
}
