import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module";
import { TenantCustomersController } from "./tenant-customers.controller";
import { TenantCustomersService } from "./tenant-customers.service";

@Module({
  imports: [NotificationsModule],
  controllers: [TenantCustomersController],
  providers: [TenantCustomersService],
})
export class TenantCustomersModule {}
