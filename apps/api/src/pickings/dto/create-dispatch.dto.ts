import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Length, Min, ValidateNested } from "class-validator";

export enum DispatchTypeDto {
  full = "full",
  partial = "partial",
  fractional = "fractional",
}

export class DispatchSourceLineDto {
  @IsUUID()
  receiptPickingId!: string;

  @IsString()
  @Length(1, 200)
  productId!: string;

  @IsNumber()
  @Min(0.0001)
  qty!: number;
}

export class CreateDispatchDto {
  @IsUUID()
  tenantCustomerId!: string;

  @IsEnum(DispatchTypeDto)
  dispatchType!: DispatchTypeDto;

  @IsOptional()
  @IsUUID()
  carrierId?: string;

  @IsOptional()
  @IsUUID()
  shipmentGroupId?: string;

  @IsOptional()
  @IsUUID()
  caseFileId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DispatchSourceLineDto)
  sourceLines!: DispatchSourceLineDto[];
}
