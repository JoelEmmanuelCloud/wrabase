import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { TenantCustomersService } from "./tenant-customers.service";
import { CreateTenantCustomerDto } from "./dto/create-tenant-customer.dto";
import { UpdateTenantCustomerDto } from "./dto/update-tenant-customer.dto";

@Controller("tenant-customers")
export class TenantCustomersController {
  constructor(private readonly tenantCustomersService: TenantCustomersService) {}

  @Get()
  list() {
    return this.tenantCustomersService.list();
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.tenantCustomersService.getById(id);
  }

  @Post()
  create(@Body() dto: CreateTenantCustomerDto) {
    return this.tenantCustomersService.create(dto);
  }

  @Patch(":id")
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateTenantCustomerDto) {
    return this.tenantCustomersService.update(id, dto);
  }
}
