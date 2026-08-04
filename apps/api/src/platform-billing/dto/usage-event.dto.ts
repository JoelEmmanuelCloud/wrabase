import { IsUUID } from "class-validator";

export class RecordShipmentUsageDto {
  @IsUUID()
  tenantId!: string;

  @IsUUID()
  caseFileId!: string;
}

export class RecordStorageUsageDto {
  @IsUUID()
  tenantId!: string;
}
