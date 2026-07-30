import { Module } from "@nestjs/common";
import { TenantCustomersController } from "./tenant-customers.controller";
import { TenantCustomersService } from "./tenant-customers.service";

@Module({
  controllers: [TenantCustomersController],
  providers: [TenantCustomersService],
})
export class TenantCustomersModule {}
