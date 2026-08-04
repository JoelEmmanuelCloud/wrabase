import { IsDateString, IsUUID } from "class-validator";

export class CreateBillingRunDto {
  @IsUUID()
  tenantId!: string;

  @IsDateString()
  periodStart!: string;

  @IsDateString()
  periodEnd!: string;
}
