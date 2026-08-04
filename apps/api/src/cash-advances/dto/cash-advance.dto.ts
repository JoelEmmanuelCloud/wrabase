import { Type } from "class-transformer";
import { IsArray, IsNumber, IsString, IsUUID, Length, Min, ValidateNested } from "class-validator";

export class CreateCashAdvanceDto {
  @IsUUID()
  caseFileId!: string;

  @IsNumber()
  @Min(0)
  amount!: number;
}

export class RetirementLineDto {
  @IsString()
  @Length(1, 500)
  lineDescription!: string;

  @IsNumber()
  @Min(0)
  amountRequested!: number;

  @IsNumber()
  @Min(0)
  amountUsed!: number;
}

export class RetireCashAdvanceDto {
  @IsUUID()
  soeCaseFileId!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RetirementLineDto)
  lines!: RetirementLineDto[];
}
