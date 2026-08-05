import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

@Injectable()
export class UsersService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) => tx.appUser.findMany({ orderBy: { createdAt: "asc" } }));
  }

  async getMe() {
    const { userId } = getRequestContext();
    return this.getById(userId);
  }

  async getById(id: string) {
    const user = await this.tenantPrisma.run((tx) => tx.appUser.findUnique({ where: { id } }));
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return user;
  }

  create(dto: CreateUserDto) {
    const { tenantId, role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only an admin can invite staff users");
    }
    return this.tenantPrisma.run((tx) =>
      tx.appUser.create({
        data: {
          tenantId,
          authUserId: dto.authUserId,
          email: dto.email,
          name: dto.name,
          role: dto.role,
          branchId: dto.branchId,
          departmentId: dto.departmentId,
          isDeliveryPerson: dto.isDeliveryPerson ?? false,
        },
      }),
    );
  }

  async update(id: string, dto: UpdateUserDto) {
    const { role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only an admin can update staff users");
    }
    await this.getById(id);
    return this.tenantPrisma.run((tx) => tx.appUser.update({ where: { id }, data: dto }));
  }
}
