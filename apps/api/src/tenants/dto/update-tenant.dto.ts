import { IsInt, IsOptional, IsString, Length, Min } from "class-validator";

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  baseCurrency?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  sessionTimeoutMinutes?: number;
}
