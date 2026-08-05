import { Module } from "@nestjs/common";
import { RealtimeModule } from "../realtime/realtime.module";
import { NotificationsController } from "./notifications.controller";
import { NotificationsService } from "./notifications.service";
import { EMAIL_PROVIDER, SMS_PROVIDER } from "./providers/providers";
import { SmtpEmailProvider } from "./providers/smtp-email-provider";
import { NullSmsProvider } from "./providers/null-sms-provider";
import { SlaAlertEventsService } from "./sla-alert-events.service";
import { RecurrenceComplianceEventsService } from "./recurrence-compliance-events.service";

@Module({
  imports: [RealtimeModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    SlaAlertEventsService,
    RecurrenceComplianceEventsService,
    { provide: EMAIL_PROVIDER, useClass: SmtpEmailProvider },
    { provide: SMS_PROVIDER, useClass: NullSmsProvider },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
