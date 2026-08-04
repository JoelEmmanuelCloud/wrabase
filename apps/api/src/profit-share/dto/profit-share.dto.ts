import { Type } from "class-transformer";
import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Max, Min } from "class-validator";

export class PutProfitShareConfigDto {
  @IsUUID()
  vendorId!: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  profitSharePct!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  withholdingTaxPct!: number;
}

export class ProfitShareReportQueryDto {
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
}
