import { Controller, Get } from "@nestjs/common";
import { WarehouseService } from "./warehouse.service";

@Controller("warehouse")
export class WarehouseController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Get("dashboard")
  dashboard() {
    return this.warehouseService.dashboard();
  }
}
