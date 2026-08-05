import { Module } from "@nestjs/common";
import { RealtimeModule } from "../realtime/realtime.module";
import { CasesController } from "./cases.controller";
import { CasesService } from "./cases.service";

@Module({
  imports: [RealtimeModule],
  controllers: [CasesController],
  providers: [CasesService],
})
export class CasesModule {}
