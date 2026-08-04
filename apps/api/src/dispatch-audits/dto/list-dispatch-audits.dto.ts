import { IsOptional, IsString, IsUUID } from "class-validator";

export class ListDispatchAuditsDto {
  @IsOptional()
  @IsUUID()
  dispatchId?: string;

  @IsOptional()
  @IsUUID()
  receiptId?: string;

  @IsOptional()
  @IsString()
  productId?: string;
}
