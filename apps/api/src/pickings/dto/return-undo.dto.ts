import { Type } from "class-transformer";
import { IsArray, IsNumber, IsString, IsUUID, Length, Min, ValidateNested } from "class-validator";

export class ReturnToStockLineDto {
  @IsUUID()
  receiptPickingId!: string;

  @IsString()
  @Length(1, 200)
  productId!: string;

  @IsUUID()
  locationId!: string;

  @IsNumber()
  @Min(0.0001)
  qty!: number;
}

export class ReturnToStockDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReturnToStockLineDto)
  lines!: ReturnToStockLineDto[];
}

export class UndoStorageLineDto {
  @IsUUID()
  storedItemId!: string;

  @IsNumber()
  @Min(0.0001)
  qty!: number;
}

export class UndoStorageDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UndoStorageLineDto)
  lines!: UndoStorageLineDto[];
}
