import { IsUUID } from "class-validator";

export class PutFleetAccountingConfigDto {
  @IsUUID()
  expenseAccountId!: string;

  @IsUUID()
  clearingAccountId!: string;

  @IsUUID()
  journalId!: string;
}
