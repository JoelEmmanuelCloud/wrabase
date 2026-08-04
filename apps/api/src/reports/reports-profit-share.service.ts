import { Injectable } from "@nestjs/common";
import { ProfitShareReportService } from "../profit-share/profit-share-report.service";
import { ProfitShareReportQueryV2Dto } from "./dto/reports-query.dto";

@Injectable()
export class ReportsProfitShareService {
  constructor(private readonly profitShareReportService: ProfitShareReportService) {}

  async profitShare(query: ProfitShareReportQueryV2Dto) {
    if (query.view === "trend") {
      const months = [];
      const yearTotals = { margin: 0, profitShareAmount: 0, withholdingTaxAmount: 0, netProfitShare: 0, closedCaseCount: 0 };
      for (let month = 1; month <= 12; month++) {
        const result = await this.profitShareReportService.generate({ year: query.year, month, currency: query.currency });
        months.push({
          month,
          closedCaseCount: result.lines.length,
          totalRevenue: result.totalRevenue,
          totalCost: result.totalCost,
          ...result.totals,
        });
        yearTotals.margin += result.totals.margin;
        yearTotals.profitShareAmount += result.totals.profitShareAmount;
        yearTotals.withholdingTaxAmount += result.totals.withholdingTaxAmount;
        yearTotals.netProfitShare += result.totals.netProfitShare;
        yearTotals.closedCaseCount += result.lines.length;
      }
      return { year: query.year, currency: query.currency, months, yearTotals };
    }

    return this.profitShareReportService.generate({ year: query.year, month: query.month, currency: query.currency });
  }
}
