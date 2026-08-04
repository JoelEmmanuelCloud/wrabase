import { IsDateString, IsUUID } from "class-validator";

export class StorageReportQueryDto {
  @IsUUID()
  customer!: string;

  @IsDateString()
  from!: string;

  @IsDateString()
  to!: string;
}
