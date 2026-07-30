import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { PlatformKeyGuard } from "../common/platform-key.guard";
import { SupportGrantsService } from "./support-grants.service";
import { CreateSupportGrantDto } from "./dto/create-support-grant.dto";

@Controller("support-grants")
@UseGuards(PlatformKeyGuard)
export class SupportGrantsController {
  constructor(private readonly supportGrantsService: SupportGrantsService) {}

  @Get()
  list() {
    return this.supportGrantsService.list();
  }

  @Post()
  create(@Body() dto: CreateSupportGrantDto) {
    return this.supportGrantsService.create(dto);
  }

  @Delete(":id")
  revoke(@Param("id", ParseUUIDPipe) id: string) {
    return this.supportGrantsService.revoke(id);
  }
}
