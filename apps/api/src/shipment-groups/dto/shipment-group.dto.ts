import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, Length } from "class-validator";

export enum ShipmentGroupTypeDto {
  vessel = "vessel",
  project = "project",
}

export class CreateShipmentGroupDto {
  @IsUUID()
  tenantCustomerId!: string;

  @IsEnum(ShipmentGroupTypeDto)
  type!: ShipmentGroupTypeDto;

  @IsString()
  @Length(1, 200)
  name!: string;

  @IsOptional()
  @IsDateString()
  etd?: string;

  @IsOptional()
  @IsDateString()
  eta?: string;
}

export class UpdateShipmentGroupDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsDateString()
  etd?: string;

  @IsOptional()
  @IsDateString()
  eta?: string;
}
