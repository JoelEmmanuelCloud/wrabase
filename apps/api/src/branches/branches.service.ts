import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateBranchDto } from "./dto/create-branch.dto";
import { UpdateBranchDto } from "./dto/update-branch.dto";

@Injectable()
export class BranchesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) => tx.branch.findMany({ orderBy: { name: "asc" } }));
  }

  async getById(id: string) {
    const branch = await this.tenantPrisma.run((tx) => tx.branch.findUnique({ where: { id } }));
    if (!branch) {
      throw new NotFoundException("Branch not found");
    }
    return branch;
  }

  create(dto: CreateBranchDto) {
    const { tenantId, role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only an admin can create branches");
    }
    return this.tenantPrisma.run((tx) => tx.branch.create({ data: { tenantId, ...dto } }));
  }

  async update(id: string, dto: UpdateBranchDto) {
    const { role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only an admin can update branches");
    }
    await this.getById(id);
    return this.tenantPrisma.run((tx) => tx.branch.update({ where: { id }, data: dto }));
  }
}
