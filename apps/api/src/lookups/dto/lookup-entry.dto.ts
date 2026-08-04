import { IsBoolean, IsOptional, IsString, Length } from "class-validator";

export class CreateLookupEntryDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateLookupEntryDto {
  @IsOptional()
  @IsString()
  @Length(1, 200)
  name?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
