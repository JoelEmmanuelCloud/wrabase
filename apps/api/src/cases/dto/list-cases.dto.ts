import { Transform } from "class-transformer";
import { IsBoolean, IsEnum, IsOptional, IsUUID } from "class-validator";
import { BusinessLineDto, MemoTypeDto, StageTypeDto } from "../../common/enums";

enum CaseFileStateDto {
  draft = "draft",
  in_progress = "in_progress",
  closed = "closed",
}

export class ListCasesDto {
  @IsOptional()
  @IsEnum(BusinessLineDto)
  businessLine?: BusinessLineDto;

  @IsOptional()
  @IsEnum(MemoTypeDto)
  memoType?: MemoTypeDto;

  @IsOptional()
  @IsEnum(CaseFileStateDto)
  state?: CaseFileStateDto;

  @IsOptional()
  @IsEnum(StageTypeDto)
  stageType?: StageTypeDto;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @IsUUID()
  customer?: string;

  @IsOptional()
  @IsUUID()
  agreement?: string;

  @IsOptional()
  @Transform(({ value }) => value === "true")
  @IsBoolean()
  overdue?: boolean;
}
