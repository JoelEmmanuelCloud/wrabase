import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { NegativeStockPoliciesService } from "./negative-stock-policies.service";
import { CreateNegativeStockPolicyDto, UpdateNegativeStockPolicyDto } from "./dto/negative-stock-policy.dto";

@Controller("negative-stock-policies")
export class NegativeStockPoliciesController {
  constructor(private readonly negativeStockPoliciesService: NegativeStockPoliciesService) {}

  @Get()
  list() {
    return this.negativeStockPoliciesService.list();
  }

  @Post()
  create(@Body() dto: CreateNegativeStockPolicyDto) {
    return this.negativeStockPoliciesService.create(dto);
  }

  @Patch(":id")
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateNegativeStockPolicyDto) {
    return this.negativeStockPoliciesService.update(id, dto);
  }
}
