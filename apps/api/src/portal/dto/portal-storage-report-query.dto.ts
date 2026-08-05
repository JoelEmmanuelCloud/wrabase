import { IsDateString } from "class-validator";

export class PortalStorageReportQueryDto {
  @IsDateString()
  from!: string;

  @IsDateString()
  to!: string;
}
