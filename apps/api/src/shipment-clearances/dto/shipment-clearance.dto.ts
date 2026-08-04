import { IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from "class-validator";

export enum ModeOfTransportDto {
  sea = "sea",
  air = "air",
  road = "road",
  rail = "rail",
}

export enum ClearanceStageDto {
  afs_received = "afs_received",
  pre_release = "pre_release",
  idec_issued = "idec_issued",
  examination = "examination",
  delivered = "delivered",
}

export class CreateShipmentClearanceDto {
  @IsUUID()
  caseFileId!: string;

  @IsString()
  @Length(1, 100)
  afsNumber!: string;

  @IsOptional()
  @IsString()
  shippingFileNumber?: string;

  @IsOptional()
  @IsString()
  poNumber?: string;

  @IsOptional()
  @IsUUID()
  coordinatorId?: string;

  @IsString()
  @Length(1, 100)
  awbBlNumber!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  pieceCount?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  containerCount20?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  containerCount40?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weightKg?: number;

  @IsEnum(ModeOfTransportDto)
  modeOfTransport!: ModeOfTransportDto;

  @IsOptional()
  @IsString()
  deliveryLocation?: string;
}

export class MarkDeliveredOverrideDto {
  @IsString()
  @Length(1, 2000)
  reason!: string;
}

export class CorrectStageDateDto {
  @IsEnum(ClearanceStageDto)
  stage!: ClearanceStageDto;

  @IsString()
  newDate!: string;

  @IsString()
  @Length(1, 2000)
  reason!: string;
}

export class AddRemarkDto {
  @IsString()
  @Length(1, 2000)
  remark!: string;
}

export class ListShipmentClearancesDto {
  @IsOptional()
  @IsUUID()
  coordinator?: string;

  @IsOptional()
  @IsString()
  deliveryLocation?: string;

  @IsOptional()
  @IsEnum(ClearanceStageDto)
  stage?: ClearanceStageDto;

  @IsOptional()
  @IsIn(["open", "delivered"])
  status?: "open" | "delivered";
}
