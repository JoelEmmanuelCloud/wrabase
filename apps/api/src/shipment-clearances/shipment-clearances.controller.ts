import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ShipmentClearancesService } from "./shipment-clearances.service";
import {
  AddRemarkDto,
  CorrectStageDateDto,
  CreateShipmentClearanceDto,
  ListShipmentClearancesDto,
  MarkDeliveredOverrideDto,
} from "./dto/shipment-clearance.dto";
import { CreateDebitNoteDto } from "./dto/debit-note.dto";

@Controller("shipment-clearances")
export class ShipmentClearancesController {
  constructor(private readonly shipmentClearancesService: ShipmentClearancesService) {}

  @Get()
  list(@Query() query: ListShipmentClearancesDto) {
    return this.shipmentClearancesService.list(query);
  }

  @Post()
  create(@Body() dto: CreateShipmentClearanceDto) {
    return this.shipmentClearancesService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.shipmentClearancesService.getById(id);
  }

  @Post(":id/advance-stage")
  advanceStage(@Param("id", ParseUUIDPipe) id: string) {
    return this.shipmentClearancesService.advanceStage(id);
  }

  @Post(":id/mark-delivered-override")
  markDeliveredOverride(@Param("id", ParseUUIDPipe) id: string, @Body() dto: MarkDeliveredOverrideDto) {
    return this.shipmentClearancesService.markDeliveredOverride(id, dto);
  }

  @Post(":id/correct-stage-date")
  correctStageDate(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CorrectStageDateDto) {
    return this.shipmentClearancesService.correctStageDate(id, dto);
  }

  @Post(":id/remarks")
  addRemark(@Param("id", ParseUUIDPipe) id: string, @Body() dto: AddRemarkDto) {
    return this.shipmentClearancesService.addRemark(id, dto);
  }

  @Get(":id/debit-notes")
  listDebitNotes(@Param("id", ParseUUIDPipe) id: string) {
    return this.shipmentClearancesService.listDebitNotes(id);
  }

  @Post(":id/debit-notes")
  createDebitNote(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateDebitNoteDto) {
    return this.shipmentClearancesService.createDebitNote(id, dto);
  }
}
