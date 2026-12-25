import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, ValidateIf } from "class-validator";

export const INVITE_HOURS = [1, 2, 24, 48, 72];

export class RotateInviteDto {
  @ValidateIf((_, value) => value !== undefined)
  @ApiPropertyOptional({ enum: INVITE_HOURS, default: 2, description: "Validity in hours" })
  @IsIn(INVITE_HOURS)
  hours?: number;
}
