import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from "class-validator";
import { BusinessLineDto } from "../../common/enums";

export class KpiQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @IsEnum(BusinessLineDto)
  businessLine?: BusinessLineDto;

  @IsOptional()
  @IsUUID()
  department?: string;

  @IsOptional()
  @IsUUID()
  customer?: string;

  @IsString()
  @Length(3, 3)
  currency!: string;
}

export class WipQueryDto {
  @IsOptional()
  @IsEnum(BusinessLineDto)
  businessLine?: BusinessLineDto;

  @IsOptional()
  @IsUUID()
  department?: string;

  @IsOptional()
  @IsUUID()
  customer?: string;
}

export class OverdueQueryDto {
  @IsOptional()
  @IsEnum(BusinessLineDto)
  businessLine?: BusinessLineDto;

  @IsOptional()
  @IsUUID()
  department?: string;
}

export class FrameAgreementsReportQueryDto {
  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}

export class ProfitShareReportQueryV2Dto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsOptional()
  @IsString()
  view?: "month" | "trend";
}

export class SalesByDepartmentQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @IsUUID()
  department?: string;

  @IsString()
  @Length(3, 3)
  currency!: string;
}

export class TopProjectsQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
