import { Controller, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { PlatformKeyGuard } from "../common/platform-key.guard";
import { TenantLifecycleService } from "./tenant-lifecycle.service";

@Controller("platform/tenants")
@UseGuards(PlatformKeyGuard)
export class TenantLifecycleController {
  constructor(private readonly tenantLifecycleService: TenantLifecycleService) {}

  @Post(":id/suspend")
  suspend(@Param("id", ParseUUIDPipe) id: string) {
    return this.tenantLifecycleService.suspend(id);
  }

  @Post(":id/reactivate")
  reactivate(@Param("id", ParseUUIDPipe) id: string) {
    return this.tenantLifecycleService.reactivate(id);
  }
}
