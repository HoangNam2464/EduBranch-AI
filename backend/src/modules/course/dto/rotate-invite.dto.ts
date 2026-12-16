import { IsIn, ValidateIf } from "class-validator";

export class RotateInviteDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsIn([1, 2, 48, 72])
  hours?: number;
}
