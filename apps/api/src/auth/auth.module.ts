import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { WorkosService } from "./workos.service";
import { PortalAuthController } from "./portal-auth.controller";
import { PortalAuthService } from "./portal-auth.service";

@Module({
  controllers: [AuthController, PortalAuthController],
  providers: [AuthService, WorkosService, PortalAuthService],
  exports: [WorkosService],
})
export class AuthModule {}
