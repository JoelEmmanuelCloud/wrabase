import { IsOptional, IsString, IsUUID, Length } from "class-validator";

export class CloneWorkflowTemplateDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;
}
