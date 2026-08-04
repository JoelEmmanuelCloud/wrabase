import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { IsInt, IsOptional, Max, Min } from "class-validator";
import { Type } from "class-transformer";
import { PlatformKeyGuard } from "../common/platform-key.guard";
import { UsageEventsService } from "./usage-events.service";
import { RecordShipmentUsageDto, RecordStorageUsageDto } from "./dto/usage-event.dto";

class RecordStorageUsagePeriodDto extends RecordStorageUsageDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  year!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month!: number;
}

class ListUsageEventsDto {
  @IsOptional()
  tenantId?: string;
}

@Controller("platform/usage-events")
@UseGuards(PlatformKeyGuard)
export class UsageEventsController {
  constructor(private readonly usageEventsService: UsageEventsService) {}

  @Get()
  list(@Query() query: ListUsageEventsDto) {
    return this.usageEventsService.list(query.tenantId);
  }

  @Post("shipment")
  recordShipment(@Body() dto: RecordShipmentUsageDto) {
    return this.usageEventsService.recordShipmentUsage(dto);
  }

  @Post("storage")
  recordStorage(@Body() dto: RecordStorageUsagePeriodDto) {
    return this.usageEventsService.recordStorageUsage(dto, dto.year, dto.month);
  }
}
