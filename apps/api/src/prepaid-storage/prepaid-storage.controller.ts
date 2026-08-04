import { Body, Controller, Get, Post } from "@nestjs/common";
import { PrepaidStorageService } from "./prepaid-storage.service";
import { CreatePrepaidStorageDto } from "./dto/prepaid-storage.dto";

@Controller("prepaid-storage")
export class PrepaidStorageController {
  constructor(private readonly prepaidStorageService: PrepaidStorageService) {}

  @Get()
  list() {
    return this.prepaidStorageService.list();
  }

  @Post()
  create(@Body() dto: CreatePrepaidStorageDto) {
    return this.prepaidStorageService.create(dto);
  }
}
