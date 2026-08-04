import { IsIn } from "class-validator";

export class ListPaymentQueueDto {
  @IsIn(["expense", "po"])
  type!: "expense" | "po";
}
