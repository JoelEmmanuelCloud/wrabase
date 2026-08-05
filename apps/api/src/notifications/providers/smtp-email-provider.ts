import { Injectable } from "@nestjs/common";
import { createTransport, Transporter } from "nodemailer";
import { EmailProvider, SendResult } from "./providers";

@Injectable()
export class SmtpEmailProvider implements EmailProvider {
  private transporter?: Transporter;

  private getTransporter(): Transporter {
    if (!this.transporter) {
      const host = process.env.SMTP_HOST;
      const port = process.env.SMTP_PORT;
      const user = process.env.SMTP_USER;
      const password = process.env.SMTP_PASSWORD;
      if (!host || !port || !user || !password) {
        throw new Error("SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASSWORD must be configured");
      }
      this.transporter = createTransport({
        host,
        port: Number(port),
        secure: Number(port) === 465,
        auth: { user, pass: password },
      });
    }
    return this.transporter;
  }

  async send(to: string, subject: string, body: string): Promise<SendResult> {
    try {
      await this.getTransporter().sendMail({
        from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
        to,
        subject,
        html: body,
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}
