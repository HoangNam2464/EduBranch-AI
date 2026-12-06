import { Transform } from "class-transformer";
import { IsString, IsUUID, MaxLength, MinLength } from "class-validator";

/**
 * SaveReasoningDto — Retrospective reasoning capture in Journey Review (Spec 024 / C3, D6).
 * Valid when non-empty after trim() (`length >= 1`) and at most 2000 characters.
 */
export class SaveReasoningDto {
  @IsUUID()
  nodeId!: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: "Reasoning text must not be empty" })
  @MaxLength(2000, { message: "Reasoning text cannot exceed 2000 characters" })
  reasoningText!: string;
}
