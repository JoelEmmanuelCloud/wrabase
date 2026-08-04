import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { ListPaymentQueueDto } from "./dto/list-payment-queue.dto";

@Injectable()
export class PaymentQueueService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListPaymentQueueDto) {
    if (query.type === "po") {
      throw new BadRequestException(
        "Purchase-order payment queue is not available until the Finance service ships purchase order creation",
      );
    }
    return this.tenantPrisma.run((tx) =>
      tx.caseFile.findMany({
        where: { readyForPayment: true, isMarkedPaid: false },
        include: {
          requesterUser: true,
          department: true,
          _count: { select: { attachments: true } },
        },
        orderBy: { requesterSignedOn: "asc" },
      }),
    );
  }

  async markPaid(id: string) {
    const { role, userId } = getRequestContext();
    if (role !== "admin" && role !== "manager") {
      throw new ForbiddenException("Only a manager or admin can clear the payment queue");
    }
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      if (!caseFile.readyForPayment) {
        throw new BadRequestException("Case is not ready for payment");
      }
      if (caseFile.isMarkedPaid) {
        throw new BadRequestException("Case has already been marked paid");
      }
      return tx.caseFile.update({
        where: { id },
        data: { isMarkedPaid: true, paidBy: userId, paidDate: new Date() },
      });
    });
  }
}
