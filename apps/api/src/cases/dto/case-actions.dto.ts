import { IsIn, IsOptional, IsString, IsUUID, Length } from "class-validator";

export class ApproveCaseDto {
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  comment?: string;

  @IsOptional()
  @IsUUID()
  subStageId?: string;
}

export class ReturnCaseDto {
  @IsUUID()
  targetStageId!: string;

  @IsString()
  @Length(1, 2000)
  reason!: string;
}

export class ForwardCaseDto {
  @IsUUID()
  targetUserId!: string;

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  comment?: string;
}

export class BranchCaseDto {
  @IsIn(["yes", "no"])
  answer!: "yes" | "no";

  @IsOptional()
  @IsString()
  @Length(0, 2000)
  comment?: string;
}

export class AddFollowerDto {
  @IsUUID()
  userId!: string;
}

export class UnfreezeRequestDto {
  @IsString()
  @Length(1, 2000)
  reason!: string;
}

export class ReferenceInfoDto {
  @IsOptional()
  @IsString()
  @Length(0, 200)
  customerCode?: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  customerReference?: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  customerProject?: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  internalReference?: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  blNumber?: string;
}

export class CreateAttachmentDto {
  @IsString()
  @Length(1, 1000)
  r2Key!: string;

  @IsString()
  @Length(1, 300)
  fileName!: string;

  @IsOptional()
  @IsUUID()
  requirementId?: string;
}
