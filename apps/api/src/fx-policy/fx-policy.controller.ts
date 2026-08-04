import { Body, Controller, Get, Put } from "@nestjs/common";
import { FxPolicyService } from "./fx-policy.service";
import { PutFxPolicyDto } from "./dto/fx-policy.dto";

@Controller("fx-policy")
export class FxPolicyController {
  constructor(private readonly fxPolicyService: FxPolicyService) {}

  @Get()
  get() {
    return this.fxPolicyService.get();
  }

  @Put()
  put(@Body() dto: PutFxPolicyDto) {
    return this.fxPolicyService.put(dto);
  }
}
