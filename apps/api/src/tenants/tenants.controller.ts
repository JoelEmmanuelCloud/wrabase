import { Body, Controller, Get, Patch, Post, UseGuards } from "@nestjs/common";
import { PlatformKeyGuard } from "../common/platform-key.guard";
import { TenantsService } from "./tenants.service";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";

@Controller("tenants")
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  @UseGuards(PlatformKeyGuard)
  list() {
    return this.tenantsService.list();
  }

  @Post()
  @UseGuards(PlatformKeyGuard)
  provision(@Body() dto: CreateTenantDto) {
    return this.tenantsService.provision(dto);
  }

  @Get("me")
  getCurrent() {
    return this.tenantsService.getCurrent();
  }

  @Patch("me")
  updateCurrent(@Body() dto: UpdateTenantDto) {
    return this.tenantsService.updateCurrent(dto);
  }
}
