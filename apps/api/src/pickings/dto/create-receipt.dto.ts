import { IsOptional, IsUUID } from "class-validator";

export class CreateReceiptDto {
  @IsUUID()
  tenantCustomerId!: string;

  @IsOptional()
  @IsUUID()
  carrierId?: string;

  @IsOptional()
  @IsUUID()
  shipmentGroupId?: string;

  @IsOptional()
  @IsUUID()
  caseFileId?: string;
}
