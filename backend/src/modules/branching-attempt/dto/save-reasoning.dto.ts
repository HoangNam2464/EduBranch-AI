import { Transform } from "class-transformer";
import { IsString, IsUUID, MaxLength, MinLength } from "class-validator";

export class SaveReasoningDto {
  @IsUUID()
  nodeId!: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: "Reasoning text must not be empty" })
  @MaxLength(2000, { message: "Reasoning text cannot exceed 2000 characters" })
  reasoningText!: string;
}
