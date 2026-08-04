import { Controller, Get, Query } from "@nestjs/common";
import { StockService } from "./stock.service";
import { ListStockDto } from "./dto/list-stock.dto";

@Controller("stock")
export class StockController {
  constructor(private readonly stockService: StockService) {}

  @Get()
  list(@Query() query: ListStockDto) {
    return this.stockService.list(query);
  }
}
