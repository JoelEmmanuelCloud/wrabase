import { IsEnum, IsOptional, IsString, IsUUID } from "class-validator";
import { ZoneTypeDto } from "../../locations/dto/location.dto";

export enum StockClassificationDto {
  dangerous = "dangerous",
  temperatureSensitive = "temperatureSensitive",
  critical = "critical",
  osd = "osd",
}

export class ListStockDto {
  @IsOptional()
  @IsUUID()
  customer?: string;

  @IsOptional()
  @IsUUID()
  location?: string;

  @IsOptional()
  @IsEnum(ZoneTypeDto)
  zoneType?: ZoneTypeDto;

  @IsOptional()
  @IsEnum(StockClassificationDto)
  classification?: StockClassificationDto;

  @IsOptional()
  @IsString()
  customerPoRef?: string;
}
