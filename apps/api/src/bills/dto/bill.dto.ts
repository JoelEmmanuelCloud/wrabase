import { IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreateBillDto {
  @IsOptional()
  @IsUUID()
  purchaseOrderId?: string;

  @IsUUID()
  vendorId!: string;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsNumber()
  @Min(0)
  amount!: number;
}

export class ListBillsDto {
  @IsOptional()
  @IsUUID()
  purchaseOrderId?: string;

  @IsOptional()
  @IsUUID()
  vendorId?: string;
}
