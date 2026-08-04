import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { withIdempotency } from "../common/idempotency";
import { CreateReceiptDto } from "./dto/create-receipt.dto";
import { AllocateReceiptDto } from "./dto/allocate-receipt.dto";
import { CreateDispatchDto } from "./dto/create-dispatch.dto";
import { ReturnToStockDto, UndoStorageDto } from "./dto/return-undo.dto";
import { ListPickingsDto } from "./dto/list-pickings.dto";

const pickingDetailInclude = {
  tenantCustomer: true,
  carrier: true,
  shipmentGroup: true,
  caseFile: true,
  storedItems: true,
  dispatchAudits: { orderBy: { createdAt: "asc" as const } },
  sourcesAsDispatch: { include: { receiptPicking: true } },
  dispatchLinesAsDispatch: true,
};

@Injectable()
export class PickingsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  listReceipts(query: ListPickingsDto) {
    return this.tenantPrisma.run((tx) =>
      tx.picking.findMany({
        where: {
          direction: "in",
          tenantCustomerId: query.tenantCustomerId,
          shipmentGroupId: query.shipmentGroupId,
        },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getReceiptById(id: string) {
    const picking = await this.tenantPrisma.run((tx) => this.findDetail(tx, id, "in"));
    if (!picking) {
      throw new NotFoundException("Receipt not found");
    }
    return picking;
  }

  createReceipt(dto: CreateReceiptDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.picking.create({
        data: {
          tenantId,
          direction: "in",
          state: "draft",
          tenantCustomerId: dto.tenantCustomerId,
          carrierId: dto.carrierId,
          shipmentGroupId: dto.shipmentGroupId,
          caseFileId: dto.caseFileId,
        },
      }),
    );
  }

  async arrive(id: string) {
    return this.transitionReceipt(id, "draft", "arrived");
  }

  async allocate(id: string, dto: AllocateReceiptDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const picking = await this.requireReceipt(tx, id);
      if (picking.state !== "arrived") {
        throw new BadRequestException(`Receipt must be in "arrived" state to allocate, got "${picking.state}"`);
      }
      for (const item of dto.items) {
        const areaSqm =
          item.lengthM !== undefined && item.widthM !== undefined ? item.lengthM * item.widthM : undefined;
        const volumeM3 =
          item.lengthM !== undefined && item.widthM !== undefined && item.heightM !== undefined
            ? item.lengthM * item.widthM * item.heightM
            : undefined;
        await tx.storedItem.create({
          data: {
            tenantId,
            productId: item.productId,
            locationId: item.locationId,
            tenantCustomerId: picking.tenantCustomerId,
            customerPoRef: item.customerPoRef,
            qty: item.qty,
            lengthM: item.lengthM,
            widthM: item.widthM,
            heightM: item.heightM,
            weightKg: item.weightKg,
            areaSqm,
            volumeM3,
            dangerous: item.dangerous ?? false,
            temperatureSensitive: item.temperatureSensitive ?? false,
            critical: item.critical ?? false,
            osd: item.osd ?? false,
            receiptId: id,
          },
        });
      }
      await tx.picking.update({ where: { id }, data: { state: "allocated" } });
      return this.findDetail(tx, id, "in");
    });
  }

  async complete(id: string) {
    return this.transitionReceipt(id, "allocated", "done");
  }

  async undoStorage(id: string, dto: UndoStorageDto, idempotencyKey: string | undefined) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      withIdempotency(tx, tenantId, "receipts.undo-storage", idempotencyKey, async () => {
        const picking = await this.requireReceipt(tx, id);
        for (const line of dto.lines) {
          const storedItem = await tx.storedItem.findUnique({ where: { id: line.storedItemId } });
          if (!storedItem || storedItem.receiptId !== id) {
            throw new NotFoundException(`Stored item ${line.storedItemId} not found on this receipt`);
          }
          if (storedItem.dispatchedAt) {
            throw new BadRequestException(`Stored item ${line.storedItemId} has already been fully dispatched`);
          }
          const qtyBefore = Number(storedItem.qty);
          if (line.qty > qtyBefore) {
            throw new BadRequestException(`Cannot undo ${line.qty}, only ${qtyBefore} stored`);
          }
          const qtyAfter = qtyBefore - line.qty;
          await tx.storedItem.update({
            where: { id: storedItem.id },
            data: { qty: qtyAfter, dispatchedAt: qtyAfter === 0 ? new Date() : null },
          });
          await tx.dispatchAudit.create({
            data: {
              tenantId,
              dispatchId: id,
              receiptId: id,
              productId: storedItem.productId,
              qtyBefore,
              qtyDispatched: line.qty,
              qtyAfter,
              actorUserId: userId,
            },
          });
        }
        return this.findDetail(tx, picking.id, "in");
      }),
    );
  }

  listDispatches(query: ListPickingsDto) {
    return this.tenantPrisma.run((tx) =>
      tx.picking.findMany({
        where: {
          direction: "out",
          tenantCustomerId: query.tenantCustomerId,
          shipmentGroupId: query.shipmentGroupId,
        },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getDispatchById(id: string) {
    const picking = await this.tenantPrisma.run((tx) => this.findDetail(tx, id, "out"));
    if (!picking) {
      throw new NotFoundException("Dispatch not found");
    }
    return picking;
  }

  async createDispatch(dto: CreateDispatchDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      for (const line of dto.sourceLines) {
        const receipt = await tx.picking.findUnique({ where: { id: line.receiptPickingId } });
        if (!receipt || receipt.direction !== "in") {
          throw new BadRequestException(`${line.receiptPickingId} is not a valid receipt`);
        }
      }
      const picking = await tx.picking.create({
        data: {
          tenantId,
          direction: "out",
          state: "awaiting_dispatch",
          dispatchType: dto.dispatchType,
          tenantCustomerId: dto.tenantCustomerId,
          carrierId: dto.carrierId,
          shipmentGroupId: dto.shipmentGroupId,
          caseFileId: dto.caseFileId,
        },
      });
      for (const line of dto.sourceLines) {
        await tx.dispatchLine.create({
          data: {
            tenantId,
            dispatchPickingId: picking.id,
            receiptPickingId: line.receiptPickingId,
            productId: line.productId,
            qtyRequested: line.qty,
          },
        });
      }
      return this.findDetail(tx, picking.id, "out");
    });
  }

  async dispatch(id: string, idempotencyKey: string | undefined) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      withIdempotency(tx, tenantId, "dispatches.dispatch", idempotencyKey, async () => {
        const picking = await this.requireDispatch(tx, id);
        if (picking.state !== "awaiting_dispatch") {
          throw new BadRequestException(
            `Dispatch must be in "awaiting_dispatch" state to execute, got "${picking.state}"`,
          );
        }
        const lines = await tx.dispatchLine.findMany({ where: { dispatchPickingId: id } });
        if (lines.length === 0) {
          throw new BadRequestException("Dispatch has no source lines");
        }
        for (const line of lines) {
          let remaining = Number(line.qtyRequested);
          const candidates = await tx.storedItem.findMany({
            where: { receiptId: line.receiptPickingId, productId: line.productId, dispatchedAt: null, qty: { gt: 0 } },
            orderBy: { receivedAt: "asc" },
          });
          for (const candidate of candidates) {
            if (remaining <= 0) {
              break;
            }
            const available = Number(candidate.qty);
            const take = Math.min(remaining, available);
            const qtyAfter = available - take;
            await tx.storedItem.update({
              where: { id: candidate.id },
              data: { qty: qtyAfter, dispatchedAt: qtyAfter === 0 ? new Date() : null },
            });
            await tx.dispatchAudit.create({
              data: {
                tenantId,
                dispatchId: id,
                receiptId: line.receiptPickingId,
                productId: line.productId,
                qtyBefore: available,
                qtyDispatched: take,
                qtyAfter,
                actorUserId: userId,
              },
            });
            remaining -= take;
          }
          if (remaining > 0) {
            throw new BadRequestException(
              `Insufficient stock for product ${line.productId} from receipt ${line.receiptPickingId}`,
            );
          }
          const existingSource = await tx.pickingSource.findUnique({
            where: {
              dispatchPickingId_receiptPickingId: {
                dispatchPickingId: id,
                receiptPickingId: line.receiptPickingId,
              },
            },
          });
          if (!existingSource) {
            await tx.pickingSource.create({
              data: { dispatchPickingId: id, receiptPickingId: line.receiptPickingId },
            });
          }
        }
        await tx.picking.update({ where: { id }, data: { state: "dispatch" } });
        return this.findDetail(tx, id, "out");
      }),
    );
  }

  async returnToStock(id: string, dto: ReturnToStockDto, idempotencyKey: string | undefined) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      withIdempotency(tx, tenantId, "dispatches.return-to-stock", idempotencyKey, async () => {
        const picking = await this.requireDispatch(tx, id);
        if (picking.state !== "dispatch") {
          throw new BadRequestException(`Dispatch must be in "dispatch" state to return stock, got "${picking.state}"`);
        }
        for (const line of dto.lines) {
          const audits = await tx.dispatchAudit.findMany({
            where: { dispatchId: id, receiptId: line.receiptPickingId, productId: line.productId },
          });
          const dispatched = audits
            .filter((a) => Number(a.qtyDispatched) > 0)
            .reduce((sum, a) => sum + Number(a.qtyDispatched), 0);
          const alreadyReturned = audits
            .filter((a) => Number(a.qtyDispatched) < 0)
            .reduce((sum, a) => sum + Math.abs(Number(a.qtyDispatched)), 0);
          const availableToReturn = dispatched - alreadyReturned;
          if (line.qty > availableToReturn) {
            throw new BadRequestException(
              `Cannot return ${line.qty} of product ${line.productId}, only ${availableToReturn} dispatched and not yet returned`,
            );
          }

          const existing = await tx.storedItem.findFirst({
            where: { receiptId: line.receiptPickingId, productId: line.productId, locationId: line.locationId },
          });
          let qtyBefore: number;
          let qtyAfter: number;
          if (existing) {
            qtyBefore = Number(existing.qty);
            qtyAfter = qtyBefore + line.qty;
            await tx.storedItem.update({
              where: { id: existing.id },
              data: { qty: qtyAfter, dispatchedAt: null },
            });
          } else {
            qtyBefore = 0;
            qtyAfter = line.qty;
            await tx.storedItem.create({
              data: {
                tenantId,
                productId: line.productId,
                locationId: line.locationId,
                tenantCustomerId: picking.tenantCustomerId,
                qty: line.qty,
                receiptId: line.receiptPickingId,
              },
            });
          }
          await tx.dispatchAudit.create({
            data: {
              tenantId,
              dispatchId: id,
              receiptId: line.receiptPickingId,
              productId: line.productId,
              qtyBefore,
              qtyDispatched: -line.qty,
              qtyAfter,
              actorUserId: userId,
            },
          });
        }
        return this.findDetail(tx, id, "out");
      }),
    );
  }

  private async transitionReceipt(id: string, from: string, to: "arrived" | "allocated" | "done") {
    return this.tenantPrisma.run(async (tx) => {
      const picking = await this.requireReceipt(tx, id);
      if (picking.state !== from) {
        throw new BadRequestException(`Receipt must be in "${from}" state, got "${picking.state}"`);
      }
      await tx.picking.update({ where: { id }, data: { state: to } });
      return this.findDetail(tx, id, "in");
    });
  }

  private async requireReceipt(tx: PrismaClient, id: string) {
    const picking = await tx.picking.findUnique({ where: { id } });
    if (!picking || picking.direction !== "in") {
      throw new NotFoundException("Receipt not found");
    }
    return picking;
  }

  private async requireDispatch(tx: PrismaClient, id: string) {
    const picking = await tx.picking.findUnique({ where: { id } });
    if (!picking || picking.direction !== "out") {
      throw new NotFoundException("Dispatch not found");
    }
    return picking;
  }

  private findDetail(tx: PrismaClient, id: string, direction: "in" | "out") {
    return tx.picking.findFirst({ where: { id, direction }, include: pickingDetailInclude });
  }
}
