import { IsBoolean, IsEnum, IsOptional, IsUUID, Length, IsString } from "class-validator";
import { AppUserRoleDto } from "./create-user.dto";

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsEnum(AppUserRoleDto)
  role?: AppUserRoleDto;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;
}
