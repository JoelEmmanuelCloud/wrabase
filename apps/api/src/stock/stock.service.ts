import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { ListStockDto } from "./dto/list-stock.dto";

@Injectable()
export class StockService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListStockDto) {
    return this.tenantPrisma.run((tx) =>
      tx.storedItem.findMany({
        where: {
          tenantCustomerId: query.customer,
          locationId: query.location,
          customerPoRef: query.customerPoRef,
          location: query.zoneType ? { zoneType: query.zoneType } : undefined,
          ...(query.classification ? { [query.classification]: true } : {}),
        },
        include: { location: true, tenantCustomer: true },
        orderBy: { receivedAt: "desc" },
      }),
    );
  }
}
