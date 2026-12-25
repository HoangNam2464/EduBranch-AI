import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";

export class UpdateCaseNodeOptionDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @IsNotEmpty({ message: "Option text is required" })
  text!: string;

  @IsString()
  @IsNotEmpty({ message: "Option consequence is required" })
  consequence!: string;

  @IsUUID(undefined, { message: "nextNodeId must be the id of a node in this case" })
  nextNodeId!: string;
}

export class UpdateCaseNodeDto {
  @IsString()
  @IsNotEmpty({ message: "Situation is required" })
  situation!: string;

  @IsOptional()
  @IsBoolean({ message: "isPivotal must be a boolean" })
  isPivotal?: boolean;

  @IsArray()
  @ArrayMaxSize(4, { message: "A node has at most 4 options" })
  @ValidateNested({ each: true })
  @Type(() => UpdateCaseNodeOptionDto)
  options!: UpdateCaseNodeOptionDto[];
}
