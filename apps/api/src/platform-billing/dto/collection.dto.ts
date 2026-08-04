import { IsEmail, IsOptional, IsUrl } from "class-validator";

export class CollectInvoiceDto {
  @IsEmail()
  email!: string;
}

export class InitiateChargeDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  callbackUrl?: string;
}
