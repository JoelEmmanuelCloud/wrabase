import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from "class-validator";

export class AllocateItemDto {
  @IsString()
  @Length(1, 200)
  productId!: string;

  @IsUUID()
  locationId!: string;

  @IsNumber()
  @Min(0.0001)
  qty!: number;

  @IsOptional()
  @IsString()
  customerPoRef?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lengthM?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  widthM?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  heightM?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weightKg?: number;

  @IsOptional()
  @IsBoolean()
  dangerous?: boolean;

  @IsOptional()
  @IsBoolean()
  temperatureSensitive?: boolean;

  @IsOptional()
  @IsBoolean()
  critical?: boolean;

  @IsOptional()
  @IsBoolean()
  osd?: boolean;
}

export class AllocateReceiptDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AllocateItemDto)
  items!: AllocateItemDto[];
}
