import { IsOptional, IsUUID } from "class-validator";

export class ListPickingsDto {
  @IsOptional()
  @IsUUID()
  tenantCustomerId?: string;

  @IsOptional()
  @IsUUID()
  shipmentGroupId?: string;
}
