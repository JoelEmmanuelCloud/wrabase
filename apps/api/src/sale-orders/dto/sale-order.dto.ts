import { IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreateSaleOrderDto {
  @IsOptional()
  @IsUUID()
  caseFileId?: string;

  @IsUUID()
  tenantCustomerId!: string;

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

export class ListSaleOrdersDto {
  @IsOptional()
  @IsUUID()
  caseFileId?: string;

  @IsOptional()
  @IsUUID()
  tenantCustomerId?: string;
}
