import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateNegativeStockPolicyDto, UpdateNegativeStockPolicyDto } from "./dto/negative-stock-policy.dto";

@Injectable()
export class NegativeStockPoliciesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) =>
      tx.negativeStockPolicy.findMany({ orderBy: [{ level: "asc" }, { refId: "asc" }] }),
    );
  }

  async create(dto: CreateNegativeStockPolicyDto) {
    const { tenantId } = getRequestContext();
    try {
      return await this.tenantPrisma.run((tx) =>
        tx.negativeStockPolicy.create({
          data: { tenantId, level: dto.level, refId: dto.refId, disallowNegative: dto.disallowNegative ?? false },
        }),
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("A policy for this level and reference already exists");
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateNegativeStockPolicyDto) {
    return this.tenantPrisma.run(async (tx) => {
      const existing = await tx.negativeStockPolicy.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException("Negative stock policy not found");
      }
      return tx.negativeStockPolicy.update({ where: { id }, data: dto });
    });
  }
}
