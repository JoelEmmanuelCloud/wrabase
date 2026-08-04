import { Body, Controller, Get, Put, Query } from "@nestjs/common";
import { IsOptional, IsUUID } from "class-validator";
import { StorageBandsService } from "./storage-bands.service";
import { PutStorageBandsDto } from "./dto/storage-bands.dto";

class ListStorageBandsDto {
  @IsOptional()
  @IsUUID()
  customer?: string;
}

@Controller("storage-bands")
export class StorageBandsController {
  constructor(private readonly storageBandsService: StorageBandsService) {}

  @Get()
  list(@Query() query: ListStorageBandsDto) {
    return this.storageBandsService.list(query.customer);
  }

  @Put()
  put(@Body() dto: PutStorageBandsDto) {
    return this.storageBandsService.put(dto);
  }
}
