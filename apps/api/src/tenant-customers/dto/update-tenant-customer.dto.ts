import { IsBoolean, IsEmail, IsOptional, IsString, Length } from "class-validator";

export class UpdateTenantCustomerDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsBoolean()
  isCarrier?: boolean;

  @IsOptional()
  @IsString()
  truckRegistration?: string;
}
