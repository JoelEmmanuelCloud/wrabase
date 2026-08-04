import { IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreateInvoiceDto {
  @IsOptional()
  @IsUUID()
  caseFileId?: string;

  @IsOptional()
  @IsUUID()
  saleOrderId?: string;

  @IsUUID()
  tenantCustomerId!: string;

  @IsOptional()
  @IsUUID()
  requirementId?: string;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsOptional()
  @IsString()
  customerCode?: string;

  @IsOptional()
  @IsString()
  customerReference?: string;

  @IsOptional()
  @IsString()
  customerProject?: string;

  @IsOptional()
  @IsString()
  internalReference?: string;

  @IsOptional()
  @IsString()
  blNumber?: string;
}

export class PostInvoiceDto {
  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  fxRate?: number;
}

export class ListInvoicesDto {
  @IsOptional()
  @IsUUID()
  caseFileId?: string;

  @IsOptional()
  @IsUUID()
  tenantCustomerId?: string;
}
