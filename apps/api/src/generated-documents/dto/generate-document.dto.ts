import { IsEnum, IsOptional, IsUUID } from "class-validator";

export enum GeneratedDocumentTypeDto {
  waybill = "waybill",
  work_instruction = "work_instruction",
  po_bill = "po_bill",
  gate_pass = "gate_pass",
  approval_print = "approval_print",
}

export class GenerateDocumentDto {
  @IsEnum(GeneratedDocumentTypeDto)
  type!: GeneratedDocumentTypeDto;

  @IsOptional()
  @IsUUID()
  workInstructionId?: string;

  @IsOptional()
  @IsUUID()
  purchaseOrderId?: string;
}
