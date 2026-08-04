import { IsDateString, IsNumber, IsOptional, IsString, Length, Min } from "class-validator";

export class CreateDebitNoteDto {
  @IsString()
  @Length(1, 100)
  dnReference!: string;

  @IsNumber()
  @Min(0)
  amount!: number;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsOptional()
  @IsDateString()
  draftDnIssuedDate?: string;

  @IsOptional()
  @IsDateString()
  incorporationLetterReceivedDate?: string;

  @IsOptional()
  @IsDateString()
  dnAssessmentReceivedDate?: string;

  @IsOptional()
  @IsDateString()
  dnAdviceSentDate?: string;

  @IsOptional()
  @IsDateString()
  dnPaidDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
