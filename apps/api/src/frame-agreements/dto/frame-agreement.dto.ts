import { IsArray, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreateFrameAgreementDto {
  @IsString()
  @Length(1, 100)
  agreementNo!: string;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsNumber()
  @Min(0)
  budgetCeiling!: number;

  @IsArray()
  @IsUUID(undefined, { each: true })
  tenantCustomerIds!: string[];
}

export class CreateRevisionDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  budgetCeiling?: number;

  @IsOptional()
  @IsArray()
  @IsUUID(undefined, { each: true })
  tenantCustomerIds?: string[];
}
