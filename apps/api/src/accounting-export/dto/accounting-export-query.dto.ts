import { IsDateString } from "class-validator";

export class AccountingExportQueryDto {
  @IsDateString()
  from!: string;

  @IsDateString()
  to!: string;
}
