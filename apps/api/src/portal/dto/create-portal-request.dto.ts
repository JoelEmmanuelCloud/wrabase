import { Type } from "class-transformer";
import { IsArray, IsObject, IsOptional, IsUUID, ValidateNested } from "class-validator";
import { CreateRequestLineDto } from "../../cases/dto/create-case.dto";

export class CreatePortalRequestDto {
  @IsUUID()
  templateId!: string;

  @IsOptional()
  @IsObject()
  consignmentDetail?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRequestLineDto)
  requestLines?: CreateRequestLineDto[];
}
