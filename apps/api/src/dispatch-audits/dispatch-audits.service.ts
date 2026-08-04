import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { ListDispatchAuditsDto } from "./dto/list-dispatch-audits.dto";

@Injectable()
export class DispatchAuditsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListDispatchAuditsDto) {
    return this.tenantPrisma.run((tx) =>
      tx.dispatchAudit.findMany({
        where: { dispatchId: query.dispatchId, receiptId: query.receiptId, productId: query.productId },
        include: { actorUser: true },
        orderBy: { createdAt: "desc" },
      }),
    );
  }
}
