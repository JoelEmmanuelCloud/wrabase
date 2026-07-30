import { IsArray, IsOptional, IsString } from "class-validator";

export class CreateApiKeyDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];
}
