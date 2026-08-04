import { IsNumber, IsString, Length, Min } from "class-validator";

export class CreatePlanDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsNumber()
  @Min(0)
  baseFee!: number;

  @IsNumber()
  @Min(0)
  perShipmentRate!: number;

  @IsNumber()
  @Min(0)
  perStorageUnitRate!: number;

  @IsString()
  @Length(3, 3)
  currency!: string;
}
