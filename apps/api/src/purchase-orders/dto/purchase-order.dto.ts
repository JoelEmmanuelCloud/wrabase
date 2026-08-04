import { IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreatePurchaseOrderDto {
  @IsOptional()
  @IsUUID()
  caseFileId?: string;

  @IsUUID()
  vendorId!: string;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsNumber()
  @Min(0)
  amount!: number;
}

export class ListPurchaseOrdersDto {
  @IsOptional()
  @IsUUID()
  caseFileId?: string;

  @IsOptional()
  @IsUUID()
  vendorId?: string;
}
