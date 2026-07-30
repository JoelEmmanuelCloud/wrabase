import { IsOptional, IsString, Length } from "class-validator";

export class UpdateBranchDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(1, 40)
  code?: string;

  @IsOptional()
  @IsString()
  address?: string;
}
