import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { PutFleetAccountingConfigDto } from "./dto/fleet-accounting-config.dto";

@Injectable()
export class FleetAccountingConfigService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  get() {
    return this.tenantPrisma.run((tx) => tx.fleetAccountingConfig.findFirst({ where: { active: true } }));
  }

  async put(dto: PutFleetAccountingConfigDto) {
    const { tenantId, role } = getRequestContext();
    if (role !== "admin" && role !== "manager") {
      throw new ForbiddenException("Only a manager or admin can configure fleet accounting");
    }
    return this.tenantPrisma.run(async (tx) => {
      const [expenseAccount, clearingAccount, journal] = await Promise.all([
        tx.account.findUnique({ where: { id: dto.expenseAccountId } }),
        tx.account.findUnique({ where: { id: dto.clearingAccountId } }),
        tx.journal.findUnique({ where: { id: dto.journalId } }),
      ]);
      if (!expenseAccount || !clearingAccount || !journal) {
        throw new NotFoundException("expenseAccountId, clearingAccountId, or journalId does not exist");
      }
      await tx.fleetAccountingConfig.updateMany({ where: { active: true }, data: { active: false } });
      return tx.fleetAccountingConfig.create({
        data: {
          tenantId,
          expenseAccountId: dto.expenseAccountId,
          clearingAccountId: dto.clearingAccountId,
          journalId: dto.journalId,
          active: true,
        },
      });
    });
  }
}
