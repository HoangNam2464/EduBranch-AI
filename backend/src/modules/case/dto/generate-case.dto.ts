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
