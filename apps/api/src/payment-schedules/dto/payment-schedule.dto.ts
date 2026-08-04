import { IsArray, IsOptional, IsString, IsUUID } from "class-validator";

export class CreatePaymentScheduleDto {
  @IsArray()
  @IsUUID(undefined, { each: true })
  invoiceIds!: string[];

  @IsOptional()
  @IsString()
  bankContact?: string;
}
