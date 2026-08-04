import { IsBoolean, IsEnum, IsOptional, IsString, IsUUID, Length } from "class-validator";
import { BusinessLineDto, MemoTypeDto } from "../../common/enums";

export class CreateWorkflowTemplateDto {
  @IsEnum(BusinessLineDto)
  businessLine!: BusinessLineDto;

  @IsEnum(MemoTypeDto)
  memoType!: MemoTypeDto;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsString()
  @Length(1, 200)
  name!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
