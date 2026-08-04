import { BadRequestException, Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { isLookupType, LookupsService } from "./lookups.service";
import { CreateLookupEntryDto, UpdateLookupEntryDto } from "./dto/lookup-entry.dto";

@Controller("lookups")
export class LookupsController {
  constructor(private readonly lookupsService: LookupsService) {}

  @Get(":type")
  list(@Param("type") type: string) {
    if (!isLookupType(type)) {
      throw new BadRequestException(`Unknown lookup type: ${type}`);
    }
    return this.lookupsService.list(type);
  }

  @Post(":type")
  create(@Param("type") type: string, @Body() dto: CreateLookupEntryDto) {
    if (!isLookupType(type)) {
      throw new BadRequestException(`Unknown lookup type: ${type}`);
    }
    return this.lookupsService.create(type, dto);
  }

  @Patch(":type/:id")
  update(@Param("type") type: string, @Param("id") id: string, @Body() dto: UpdateLookupEntryDto) {
    if (!isLookupType(type)) {
      throw new BadRequestException(`Unknown lookup type: ${type}`);
    }
    return this.lookupsService.update(type, id, dto);
  }
}
