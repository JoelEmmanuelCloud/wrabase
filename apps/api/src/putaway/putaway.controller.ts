import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { PutawayService } from "./putaway.service";
import { CreatePutawayDto, ResolveMismatchDto, ScanPutawayDto } from "./dto/putaway.dto";

@Controller("putaway")
export class PutawayController {
  constructor(private readonly putawayService: PutawayService) {}

  @Get()
  list() {
    return this.putawayService.list();
  }

  @Post()
  create(@Body() dto: CreatePutawayDto) {
    return this.putawayService.create(dto);
  }

  @Post(":id/scan")
  scan(@Param("id", ParseUUIDPipe) id: string, @Body() dto: ScanPutawayDto) {
    return this.putawayService.scan(id, dto);
  }

  @Post(":id/resolve-mismatch")
  resolveMismatch(@Param("id", ParseUUIDPipe) id: string, @Body() dto: ResolveMismatchDto) {
    return this.putawayService.resolveMismatch(id, dto);
  }
}
