import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreateFuelLogDto {
  @IsDateString()
  date!: string;

  @IsNumber()
  @Min(0)
  odometer!: number;

  @IsNumber()
  @Min(0.0001)
  volume!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}

export enum FleetServiceTypeDto {
  planned = "planned",
  unplanned = "unplanned",
}

export enum FleetServiceLogStateDto {
  in_progress = "in_progress",
  done = "done",
}

export class CreateServiceLogDto {
  @IsDateString()
  date!: string;

  @IsEnum(FleetServiceTypeDto)
  serviceType!: FleetServiceTypeDto;

  @IsNumber()
  @Min(0)
  odometer!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsUUID()
  vendorId?: string;
}

export class UpdateServiceLogDto {
  @IsEnum(FleetServiceLogStateDto)
  state!: FleetServiceLogStateDto;
}

export enum FleetExpenseTypeDto {
  toll = "toll",
  parking = "parking",
  fine = "fine",
  driver_fee = "driver_fee",
  accident = "accident",
  other = "other",
}

export class CreateExpenseLogDto {
  @IsDateString()
  date!: string;

  @IsEnum(FleetExpenseTypeDto)
  expenseType!: FleetExpenseTypeDto;

  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;

  @IsOptional()
  @IsString()
  description?: string;
}
