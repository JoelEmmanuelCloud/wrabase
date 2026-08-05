import { IsEnum, IsInt, IsOptional, IsString, Length, Min } from "class-validator";

export enum DocumentCategoryDto {
  packing_list = "packing_list",
  waybill_ack = "waybill_ack",
  invoice = "invoice",
  po = "po",
  other = "other",
}

export class RequestUploadUrlDto {
  @IsString()
  @Length(1, 300)
  fileName!: string;

  @IsString()
  @Length(1, 200)
  contentType!: string;

  @IsOptional()
  @IsString()
  folderId?: string;
}

export class CreateDocumentDto {
  @IsString()
  @Length(1, 1000)
  r2Key!: string;

  @IsString()
  @Length(1, 300)
  fileName!: string;

  @IsOptional()
  @IsEnum(DocumentCategoryDto)
  category?: DocumentCategoryDto;

  @IsOptional()
  @IsString()
  folderId?: string;
}

export class CreateFolderDto {
  @IsString()
  @Length(1, 200)
  name!: string;

  @IsOptional()
  @IsString()
  parentFolderId?: string;
}

export class SetRecurrenceDto {
  @IsInt()
  @Min(1)
  intervalDays!: number;

  @IsString()
  @Length(1, 50)
  periodType!: string;

  @IsInt()
  @Min(1)
  maxSubmissionWindowDays!: number;
}
