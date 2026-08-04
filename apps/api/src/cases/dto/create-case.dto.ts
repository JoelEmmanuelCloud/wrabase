import { Type } from "class-transformer";
import {
  IsArray,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from "class-validator";

export class CreateRequestLineDto {
  @IsString()
  @Length(1, 500)
  description!: string;

  @IsNumber()
  @Min(0)
  qtyRequested!: number;
}

export class CreateCaseDto {
  @IsUUID()
  templateId!: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @IsUUID()
  tenantCustomerId?: string;

  @IsOptional()
  @IsUUID()
  frameAgreementId?: string;

  @IsOptional()
  @IsString()
  crmLeadRef?: string;

  @IsOptional()
  @IsString()
  projectRef?: string;

  @IsOptional()
  @IsObject()
  consignmentDetail?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRequestLineDto)
  requestLines?: CreateRequestLineDto[];

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  followerUserIds?: string[];
}

export class CreateChildCaseDto {
  @IsOptional()
  @IsUUID()
  tenantCustomerId?: string;

  @IsOptional()
  @IsObject()
  consignmentDetail?: Record<string, unknown>;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateRequestLineDto)
  requestLines?: CreateRequestLineDto[];
}
