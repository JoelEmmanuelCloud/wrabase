import { IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export enum PaymentDirectionDto {
  inbound = "inbound",
  outbound = "outbound",
}

export class CreatePaymentDto {
  @IsEnum(PaymentDirectionDto)
  direction!: PaymentDirectionDto;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsString()
  @Length(1, 100)
  method!: string;

  @IsOptional()
  @IsUUID()
  relatedInvoiceId?: string;

  @IsOptional()
  @IsUUID()
  relatedBillId?: string;

  @IsOptional()
  @IsBoolean()
  isInternalTransfer?: boolean;

  @IsDateString()
  date!: string;
}

export class ListPaymentsDto {
  @IsOptional()
  @IsUUID()
  relatedInvoiceId?: string;

  @IsOptional()
  @IsUUID()
  relatedBillId?: string;
}
