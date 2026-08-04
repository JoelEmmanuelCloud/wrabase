import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from "class-validator";
import { ApproverResolutionTypeDto, StageTypeDto } from "../../common/enums";

export class StageGatesDto {
  @IsOptional()
  @IsBoolean()
  requirePoConfirmation?: boolean;

  @IsOptional()
  @IsBoolean()
  requireSoConfirmation?: boolean;

  @IsOptional()
  @IsBoolean()
  requireBillPayment?: boolean;

  @IsOptional()
  @IsBoolean()
  requireWaybillDetail?: boolean;

  @IsOptional()
  @IsBoolean()
  budgetFreezeOnEntry?: boolean;
}

export class StageBranchConditionDto {
  @IsOptional()
  @IsUUID()
  yesSkipsStageId?: string;

  @IsOptional()
  @IsUUID()
  noSkipsStageId?: string;
}

export class StageApproverSyncDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsEnum(ApproverResolutionTypeDto)
  resolutionType!: ApproverResolutionTypeDto;

  @IsOptional()
  @IsUUID()
  userId?: string;
}

export class StageDocumentRequirementSyncDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @Length(1, 200)
  name!: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;
}

export class StageInvoiceRequirementSyncDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @Length(1, 500)
  description!: string;
}

export class SubStageSyncDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @Length(1, 200)
  name!: string;

  @IsInt()
  @Min(1)
  sequence!: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageApproverSyncDto)
  approvers?: StageApproverSyncDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageDocumentRequirementSyncDto)
  documentRequirements?: StageDocumentRequirementSyncDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageInvoiceRequirementSyncDto)
  invoiceRequirements?: StageInvoiceRequirementSyncDto[];
}

export class StageSyncDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsInt()
  @Min(1)
  sequence!: number;

  @IsEnum(StageTypeDto)
  stageType!: StageTypeDto;

  @IsOptional()
  @IsInt()
  @Min(1)
  slaDays?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => StageBranchConditionDto)
  branchCondition?: StageBranchConditionDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => StageGatesDto)
  gates?: StageGatesDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageApproverSyncDto)
  approvers?: StageApproverSyncDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageDocumentRequirementSyncDto)
  documentRequirements?: StageDocumentRequirementSyncDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageInvoiceRequirementSyncDto)
  invoiceRequirements?: StageInvoiceRequirementSyncDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubStageSyncDto)
  subStages?: SubStageSyncDto[];
}
