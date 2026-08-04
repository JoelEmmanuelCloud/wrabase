import { Transform } from "class-transformer";
import { IsBoolean, IsEnum, IsOptional, IsUUID } from "class-validator";
import { BusinessLineDto, MemoTypeDto } from "../../common/enums";

export class ListWorkflowTemplatesDto {
  @IsOptional()
  @IsEnum(BusinessLineDto)
  businessLine?: BusinessLineDto;

  @IsOptional()
  @IsEnum(MemoTypeDto)
  memoType?: MemoTypeDto;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @Transform(({ value }) => value === "true")
  @IsBoolean()
  active?: boolean;
}
