import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export type CaseGenerationLearningMode = "BRANCHING_STUDY" | "REVIEW_STUDY";

/**
 * Body of POST /cases/generate (BE-015, DEC-01 -> A, Spec 020 C7 / T1).
 * Supports both BRANCHING_STUDY (default) and REVIEW_STUDY grounded in >= 1 COMPLETED
 * course material, plus persistent PostgreSQL idempotencyKey (8..128 chars).
 */
export class GenerateCaseDto {
  @IsUUID()
  courseId!: string;

  @IsOptional()
  @IsIn(["BRANCHING_STUDY", "REVIEW_STUDY"])
  learningMode?: CaseGenerationLearningMode;

  @IsArray()
  @ArrayMinSize(1)
  @IsUUID(undefined, { each: true })
  materialIds!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  topicHint?: string;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(10)
  numNodes?: number;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  idempotencyKey?: string;
}
