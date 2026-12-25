import {
  IsUUID,
  Validate,
  ValidateIf,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@ValidatorConstraint({ name: "challengeTargetXor", async: false })
export class ChallengeTargetXorConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    const obj = args.object as CreateSessionDto;
    const hasReasoning = obj.reasoningId !== undefined;
    const hasReview = obj.reviewSubmissionId !== undefined;
    if (hasReasoning === hasReview) {
      return false;
    }
    if (hasReasoning) {
      return typeof obj.reasoningId === "string" && UUID_RE.test(obj.reasoningId);
    }
    return typeof obj.reviewSubmissionId === "string" && UUID_RE.test(obj.reviewSubmissionId);
  }

  defaultMessage(): string {
    return "Exactly one of reasoningId or reviewSubmissionId must be a valid UUID";
  }
}

export class CreateSessionDto {
  @Validate(ChallengeTargetXorConstraint)
  reasoningId?: string;

  @ValidateIf((o) => o.reviewSubmissionId !== undefined)
  @IsUUID("all", { message: "reviewSubmissionId must be a valid UUID" })
  reviewSubmissionId?: string;

  @ValidateIf((o) => o.caseId !== undefined)
  @IsUUID("all", { message: "caseId must be a valid UUID" })
  caseId?: string;
}
