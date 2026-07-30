import { IsInt, IsOptional, IsString, Length, Matches, Min } from "class-validator";

export class CreateTenantDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsString()
  @Matches(/^[a-z0-9-]{2,60}$/)
  slug!: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  baseCurrency?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  sessionTimeoutMinutes?: number;

  @IsOptional()
  @IsString()
  authOrgId?: string;
}
