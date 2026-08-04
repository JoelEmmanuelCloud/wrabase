import { IsNumber, IsOptional, IsString, Length, Min } from "class-validator";

export class CreateWorkInstructionDto {
  @IsString()
  @Length(1, 20000)
  description!: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  workOrderCode?: string;
}

export class UpdateWorkInstructionDto {
  @IsOptional()
  @IsString()
  @Length(1, 20000)
  description?: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  workOrderCode?: string;
}

export class CreateWorkInstructionLineDto {
  @IsString()
  @Length(1, 300)
  item!: string;

  @IsNumber()
  @Min(0)
  workPrice!: number;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  referenceAgreement?: string;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  poOrQuoteNumber?: string;
}

export class UpdateWorkInstructionLineDto {
  @IsOptional()
  @IsString()
  @Length(1, 300)
  item?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  workPrice?: number;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  referenceAgreement?: string;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  poOrQuoteNumber?: string;
}
