import { IsArray, IsString, IsUUID, Length } from "class-validator";

export class PutDocumentSyncConfigDto {
  @IsString()
  @Length(1, 200)
  azureTenantId!: string;

  @IsString()
  @Length(1, 200)
  clientId!: string;

  @IsString()
  @Length(1, 500)
  clientSecret!: string;

  @IsString()
  @Length(1, 200)
  siteHostname!: string;

  @IsString()
  @Length(1, 500)
  sitePath!: string;

  @IsString()
  @Length(1, 200)
  driveName!: string;
}

export class BulkExportDto {
  @IsArray()
  @IsUUID(undefined, { each: true })
  caseIds!: string[];
}
