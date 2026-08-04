import { Controller, Get, Query } from "@nestjs/common";
import { DispatchAuditsService } from "./dispatch-audits.service";
import { ListDispatchAuditsDto } from "./dto/list-dispatch-audits.dto";

@Controller("dispatch-audits")
export class DispatchAuditsController {
  constructor(private readonly dispatchAuditsService: DispatchAuditsService) {}

  @Get()
  list(@Query() query: ListDispatchAuditsDto) {
    return this.dispatchAuditsService.list(query);
  }
}
