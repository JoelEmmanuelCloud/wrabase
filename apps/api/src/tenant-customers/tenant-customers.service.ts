import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { NotificationsService } from "../notifications/notifications.service";
import { NotificationChannelDto } from "../notifications/dto/send-notification.dto";
import { CreateTenantCustomerDto } from "./dto/create-tenant-customer.dto";
import { UpdateTenantCustomerDto } from "./dto/update-tenant-customer.dto";
import { InvitePortalUserDto } from "./dto/invite-portal-user.dto";

const PORTAL_INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class TenantCustomersService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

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

  async invitePortalUser(tenantCustomerId: string, dto: InvitePortalUserDto) {
    const { tenantId, userId, role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only an admin can invite portal users");
    }
    await this.getById(tenantCustomerId);
    const email = dto.email.toLowerCase();
    const expiresAt = new Date(Date.now() + PORTAL_INVITE_TTL_MS);

    const invite = await this.tenantPrisma.run(async (tx) => {
      await tx.portalInvite.deleteMany({ where: { tenantCustomerId, email, acceptedAt: null } });
      return tx.portalInvite.create({
        data: { tenantId, tenantCustomerId, email, invitedByUserId: userId, expiresAt },
      });
    });

    const loginUrl = `${process.env.API_PUBLIC_URL ?? "http://localhost:4000"}/portal/auth/login?tenantId=${tenantId}`;
    await this.notificationsService.send({
      channel: NotificationChannelDto.email,
      recipient: email,
      template: "portal_invite",
      subject: "You've been invited to the client portal",
      body: `You've been invited to access the client portal. Sign in here: ${loginUrl}`,
    });

    return invite;
  }

  async listPortalUsers(tenantCustomerId: string) {
    await this.getById(tenantCustomerId);
    return this.tenantPrisma.run(async (tx) => {
      const [users, pendingInvites] = await Promise.all([
        tx.tenantCustomerUser.findMany({ where: { tenantCustomerId }, orderBy: { createdAt: "desc" } }),
        tx.portalInvite.findMany({ where: { tenantCustomerId, acceptedAt: null }, orderBy: { createdAt: "desc" } }),
      ]);
      return { users, pendingInvites };
    });
  }
}
