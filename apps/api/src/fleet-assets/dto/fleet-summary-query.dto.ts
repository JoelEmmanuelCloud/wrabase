import { IsDateString } from "class-validator";

export class FleetSummaryQueryDto {
  @IsDateString()
  from!: string;

  @IsDateString()
  to!: string;
}
