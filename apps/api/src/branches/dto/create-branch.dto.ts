import { IsOptional, IsString, Length } from "class-validator";

export class CreateBranchDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsString()
  @Length(1, 40)
  code!: string;

  @IsOptional()
  @IsString()
  address?: string;
}
