import { IsBoolean, IsEnum, IsOptional, IsString, Length } from "class-validator";

export enum NegativeStockLevelDto {
  product = "product",
  category = "category",
  location = "location",
}

export class CreateNegativeStockPolicyDto {
  @IsEnum(NegativeStockLevelDto)
  level!: NegativeStockLevelDto;

  @IsString()
  @Length(1, 200)
  refId!: string;

  @IsOptional()
  @IsBoolean()
  disallowNegative?: boolean;
}

export class UpdateNegativeStockPolicyDto {
  @IsOptional()
  @IsBoolean()
  disallowNegative?: boolean;
}
