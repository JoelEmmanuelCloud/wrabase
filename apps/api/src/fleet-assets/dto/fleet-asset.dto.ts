import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Length, Min } from "class-validator";

export enum FleetAssetTypeDto {
  truck = "truck",
  trailer = "trailer",
  pickup = "pickup",
  generator = "generator",
  forklift = "forklift",
  other = "other",
}

export enum FuelTypeDto {
  petrol = "petrol",
  diesel = "diesel",
  electric = "electric",
  hybrid = "hybrid",
  none = "none",
}

export enum OwnershipStatusDto {
  owned = "owned",
  rented = "rented",
  sold = "sold",
}

export enum FleetAssetStatusDto {
  available = "available",
  booked = "booked",
  under_repair = "under_repair",
  sold = "sold",
}

export class CreateFleetAssetDto {
  @IsString()
  @Length(1, 50)
  assetCode!: string;

  @IsEnum(FleetAssetTypeDto)
  assetType!: FleetAssetTypeDto;

  @IsOptional()
  @IsString()
  make?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsInt()
  year?: number;

  @IsOptional()
  @IsString()
  vinSerialNumber?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  tankCapacity?: number;

  @IsOptional()
  @IsEnum(FuelTypeDto)
  fuelType?: FuelTypeDto;

  @IsOptional()
  @IsString()
  garageLocation?: string;

  @IsOptional()
  @IsString()
  insuranceCompany?: string;

  @IsOptional()
  @IsString()
  insurancePolicyNumber?: string;

  @IsOptional()
  @IsEnum(OwnershipStatusDto)
  ownershipStatus?: OwnershipStatusDto;
}

export class UpdateFleetAssetDto {
  @IsOptional()
  @IsString()
  make?: string;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsInt()
  year?: number;

  @IsOptional()
  @IsString()
  vinSerialNumber?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  tankCapacity?: number;

  @IsOptional()
  @IsEnum(FuelTypeDto)
  fuelType?: FuelTypeDto;

  @IsOptional()
  @IsString()
  garageLocation?: string;

  @IsOptional()
  @IsString()
  insuranceCompany?: string;

  @IsOptional()
  @IsString()
  insurancePolicyNumber?: string;

  @IsOptional()
  @IsEnum(OwnershipStatusDto)
  ownershipStatus?: OwnershipStatusDto;

  @IsOptional()
  @IsEnum(FleetAssetStatusDto)
  status?: FleetAssetStatusDto;
}

export class ListFleetAssetsDto {
  @IsOptional()
  @IsEnum(FleetAssetTypeDto)
  assetType?: FleetAssetTypeDto;

  @IsOptional()
  @IsEnum(FleetAssetStatusDto)
  status?: FleetAssetStatusDto;

  @IsOptional()
  @IsEnum(OwnershipStatusDto)
  ownershipStatus?: OwnershipStatusDto;
}
