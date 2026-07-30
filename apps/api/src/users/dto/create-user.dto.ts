import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, IsUUID, Length } from "class-validator";

export enum AppUserRoleDto {
  admin = "admin",
  manager = "manager",
  ops = "ops",
  driver = "driver",
}

export class CreateUserDto {
  @IsString()
  authUserId!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @Length(1, 200)
  name!: string;

  @IsEnum(AppUserRoleDto)
  role!: AppUserRoleDto;

  @IsOptional()
  @IsUUID()
  branchId?: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;

  @IsOptional()
  @IsBoolean()
  isDeliveryPerson?: boolean;
}
