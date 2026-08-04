import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { ShipmentGroupsService } from "./shipment-groups.service";
import { CreateShipmentGroupDto, UpdateShipmentGroupDto } from "./dto/shipment-group.dto";

@Controller("shipment-groups")
export class ShipmentGroupsController {
  constructor(private readonly shipmentGroupsService: ShipmentGroupsService) {}

  @Get()
  list() {
    return this.shipmentGroupsService.list();
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.shipmentGroupsService.getById(id);
  }

  @Post()
  create(@Body() dto: CreateShipmentGroupDto) {
    return this.shipmentGroupsService.create(dto);
  }

  @Patch(":id")
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateShipmentGroupDto) {
    return this.shipmentGroupsService.update(id, dto);
  }
}
