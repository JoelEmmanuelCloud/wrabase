import { IsDateString, IsString, IsUUID, Length } from "class-validator";

export class CreateSupportGrantDto {
  @IsUUID()
  tenantId!: string;

  @IsString()
  @Length(1, 200)
  platformUser!: string;

  @IsString()
  @Length(1, 1000)
  reason!: string;

  @IsDateString()
  expiresAt!: string;
}
