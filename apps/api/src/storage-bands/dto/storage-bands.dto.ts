import { Type } from "class-transformer";
import { IsArray, IsNumber, IsOptional, IsUUID, Min, ValidateNested } from "class-validator";

export class StorageBandLineDto {
  @IsNumber()
  @Min(0)
  bandFrom!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  bandTo?: number;

  @IsNumber()
  @Min(0)
  rate!: number;
}

export class PutStorageBandsDto {
  @IsUUID()
  tenantCustomerId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StorageBandLineDto)
  lines!: StorageBandLineDto[];
}
