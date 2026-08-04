import { IsOptional, IsString, IsUUID } from "class-validator";

export class AssignDriverDto {
  @IsUUID()
  driverId!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
