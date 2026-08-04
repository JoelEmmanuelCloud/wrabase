import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export enum ZoneTypeDto {
  main = "main",
  bonded = "bonded",
  covered_stacking = "covered_stacking",
  open_stacking = "open_stacking",
}

export class CreateLocationDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsEnum(ZoneTypeDto)
  zoneType!: ZoneTypeDto;

  @IsNumber()
  @Min(0)
  areaSqm!: number;

  @IsOptional()
  @IsUUID()
  parentLocationId?: string;
}

export class UpdateLocationDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsEnum(ZoneTypeDto)
  zoneType?: ZoneTypeDto;

  @IsOptional()
  @IsNumber()
  @Min(0)
  areaSqm?: number;

  @IsOptional()
  @IsUUID()
  parentLocationId?: string;
}
