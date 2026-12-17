import { Transform } from "class-transformer";
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Matches,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";

@ValidatorConstraint({ name: "isOneTargetXor", async: false })
export class IsOneTargetXorConstraint implements ValidatorConstraintInterface {
  validate(_value: any, args: ValidationArguments) {
    const obj = args.object as Record<string, any>;
    const hasBranching =
      typeof obj.branchingAttemptId === "string" && obj.branchingAttemptId.trim().length > 0;
    const hasReview =
      typeof obj.reviewSubmissionId === "string" && obj.reviewSubmissionId.trim().length > 0;

    return (hasBranching || hasReview) && !(hasBranching && hasReview);
  }

  defaultMessage(_args: ValidationArguments) {
    return "Exactly one of branchingAttemptId or reviewSubmissionId must be provided";
  }
}

export class CreateLecturerFeedbackDto {
  @IsOptional()
  @IsUUID("all", { message: "branchingAttemptId must be a valid UUID" })
  branchingAttemptId?: string;

  @IsOptional()
  @IsUUID("all", { message: "reviewSubmissionId must be a valid UUID" })
  reviewSubmissionId?: string;

  @Validate(IsOneTargetXorConstraint)
  @Transform(({ value }) => (typeof value === "string" ? value.trim().normalize("NFC") : value))
  @IsString()
  @Matches(/^(?:[^\p{L}]*\p{L}){11}/u, { message: "Feedback requires at least 11 letters" })
  @MaxLength(3000, { message: "feedbackText must not exceed 3000 characters" })
  feedbackText!: string;
}
