import { IsDateString, IsOptional, IsString, IsUUID } from "class-validator";

export class CreateSubscriptionDto {
  @IsUUID()
  tenantId!: string;

  @IsUUID()
  planId!: string;

  @IsDateString()
  cycleAnchor!: string;

  @IsOptional()
  @IsString()
  paymentAuthorizationRef?: string;
}
