import { Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateTenantCustomerDto } from "./dto/create-tenant-customer.dto";
import { UpdateTenantCustomerDto } from "./dto/update-tenant-customer.dto";

@Injectable()
export class TenantCustomersService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) => tx.tenantCustomer.findMany({ orderBy: { name: "asc" } }));
  }

  async getById(id: string) {
    const customer = await this.tenantPrisma.run((tx) => tx.tenantCustomer.findUnique({ where: { id } }));
    if (!customer) {
      throw new NotFoundException("Tenant customer not found");
    }
    return customer;
  }

  create(dto: CreateTenantCustomerDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.tenantCustomer.create({ data: { tenantId, isCarrier: false, ...dto } }),
    );
  }

  async update(id: string, dto: UpdateTenantCustomerDto) {
    await this.getById(id);
    return this.tenantPrisma.run((tx) => tx.tenantCustomer.update({ where: { id }, data: dto }));
  }
}
