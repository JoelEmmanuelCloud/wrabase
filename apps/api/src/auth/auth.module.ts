import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { WorkosService } from "./workos.service";

@Module({
  controllers: [AuthController],
  providers: [AuthService, WorkosService],
  exports: [WorkosService],
})
export class AuthModule {}
