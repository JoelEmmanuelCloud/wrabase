import { Inject, Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { EMAIL_PROVIDER, EmailProvider, SMS_PROVIDER, SmsProvider } from "./providers/providers";
import { SendNotificationDto } from "./dto/send-notification.dto";

@Injectable()
export class NotificationsService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly realtimeGateway: RealtimeGateway,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: EmailProvider,
    @Inject(SMS_PROVIDER) private readonly smsProvider: SmsProvider,
  ) {}

  list(recipient?: string) {
    return this.tenantPrisma.run((tx) =>
      tx.notificationLog.findMany({ where: { recipient }, orderBy: { createdAt: "desc" } }),
    );
  }

  async send(dto: SendNotificationDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const log = await tx.notificationLog.create({
        data: {
          tenantId,
          channel: dto.channel,
          recipient: dto.recipient,
          template: dto.template,
          status: "pending",
        },
      });

      let result: { success: boolean; error?: string } = { success: true };
      if (dto.channel === "email") {
        result = await this.emailProvider.send(dto.recipient, dto.subject ?? dto.template, dto.body ?? "");
      } else if (dto.channel === "sms") {
        result = await this.smsProvider.send(dto.recipient, dto.body ?? "");
      }

      const updated = await tx.notificationLog.update({
        where: { id: log.id },
        data: { status: result.success ? "sent" : "failed", sentAt: result.success ? new Date() : undefined },
      });

      this.realtimeGateway.emitToTenant(tenantId, "notification.created", {
        id: updated.id,
        channel: updated.channel,
        recipient: updated.recipient,
        template: updated.template,
        status: updated.status,
      });

      return { ...updated, providerError: result.error };
    });
  }
}
