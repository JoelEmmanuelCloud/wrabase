import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateDepartmentDto } from "./dto/create-department.dto";
import { UpdateDepartmentDto } from "./dto/update-department.dto";

@Injectable()
export class DepartmentsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) => tx.department.findMany({ orderBy: { name: "asc" } }));
  }

  async getById(id: string) {
    const department = await this.tenantPrisma.run((tx) => tx.department.findUnique({ where: { id } }));
    if (!department) {
      throw new NotFoundException("Department not found");
    }
    return department;
  }

  create(dto: CreateDepartmentDto) {
    const { tenantId, role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only an admin can create departments");
    }
    return this.tenantPrisma.run((tx) => tx.department.create({ data: { tenantId, ...dto } }));
  }

  async update(id: string, dto: UpdateDepartmentDto) {
    const { role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only an admin can update departments");
    }
    await this.getById(id);
    return this.tenantPrisma.run((tx) => tx.department.update({ where: { id }, data: dto }));
  }
}
