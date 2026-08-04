import { IsBoolean, IsOptional, IsUUID } from "class-validator";

export class CreatePutawayDto {
  @IsUUID()
  storedItemId!: string;

  @IsOptional()
  @IsUUID()
  expectedLocationId?: string;
}

export class ScanPutawayDto {
  @IsUUID()
  locationId!: string;
}

export class ResolveMismatchDto {
  @IsBoolean()
  acceptScannedLocation!: boolean;
}
