import { IsOptional, IsString, IsUUID, Length } from "class-validator";

export class UpdateDepartmentDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsUUID()
  managerUserId?: string;

  @IsOptional()
  @IsString()
  @Length(1, 10)
  prefixCode?: string;

  @IsOptional()
  @IsString()
  @Length(1, 10)
  suffixCode?: string;
}
