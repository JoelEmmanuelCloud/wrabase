import { IsDateString, IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export class CreateStaffLoanDto {
  @IsUUID()
  caseFileId!: string;

  @IsString()
  @Length(1, 100)
  loanType!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsInt()
  @Min(1)
  numPeriods!: number;

  @IsString()
  @Length(1, 100)
  periodLength!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  periodLengthMonths?: number;

  @IsDateString()
  startDate!: string;
}
