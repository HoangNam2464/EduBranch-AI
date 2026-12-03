import { IsArray, IsOptional, IsString } from "class-validator";

export class UpdateCaseDto {
  @IsOptional()
  @IsString({ message: "title must be a string" })
  title?: string;

  @IsOptional()
  @IsString({ message: "description must be a string" })
  description?: string;

  @IsOptional()
  @IsString({ message: "contextText must be a string" })
  contextText?: string;

  @IsOptional()
  @IsString({ message: "problemText must be a string" })
  problemText?: string;

  @IsOptional()
  @IsArray({ message: "nodes must be an array" })
  nodes?: any[];
}
