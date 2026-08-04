import { IsArray, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreatePrepaidStorageDto {
  @IsUUID()
  tenantCustomerId!: string;

  @IsString()
  @Length(1, 200)
  containerRef!: string;

  @IsNumber()
  @Min(0)
  flatRate!: number;

  @IsString()
  @Length(1, 100)
  period!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  storedItemIds?: string[];
}
