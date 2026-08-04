import { IsInt, IsNumber, Min } from "class-validator";

export class PutBudgetDto {
  @IsInt()
  year!: number;

  @IsNumber()
  @Min(0)
  plannedServiceBudget!: number;

  @IsNumber()
  @Min(0)
  unplannedServiceBudget!: number;

  @IsNumber()
  @Min(0)
  fuelBudget!: number;

  @IsNumber()
  @Min(0)
  otherExpenseBudget!: number;
}
