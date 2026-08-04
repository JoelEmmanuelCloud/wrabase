import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import {
  AddRemarkDto,
  ClearanceStageDto,
  CorrectStageDateDto,
  CreateShipmentClearanceDto,
  ListShipmentClearancesDto,
  MarkDeliveredOverrideDto,
} from "./dto/shipment-clearance.dto";
import { CreateDebitNoteDto } from "./dto/debit-note.dto";

const STAGE_ORDER: ClearanceStageDto[] = [
  ClearanceStageDto.afs_received,
  ClearanceStageDto.pre_release,
  ClearanceStageDto.idec_issued,
  ClearanceStageDto.examination,
  ClearanceStageDto.delivered,
];

const STAGE_DATE_FIELD: Record<ClearanceStageDto, string> = {
  [ClearanceStageDto.afs_received]: "dateAfsReceived",
  [ClearanceStageDto.pre_release]: "datePreRelease",
  [ClearanceStageDto.idec_issued]: "dateIdecIssued",
  [ClearanceStageDto.examination]: "dateExamination",
  [ClearanceStageDto.delivered]: "dateDelivered",
};

const clearanceDetailInclude = {
  caseFile: true,
  coordinator: true,
  stageHistory: { orderBy: { changedAt: "asc" as const } },
  debitNotes: { orderBy: { createdAt: "asc" as const } },
  statusRemarks: { orderBy: { remarkAt: "asc" as const } },
};

@Injectable()
export class ShipmentClearancesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListShipmentClearancesDto) {
    let stageFilter: ClearanceStageDto | { not: ClearanceStageDto } | undefined = query.stage;
    if (query.status === "delivered") {
      stageFilter = ClearanceStageDto.delivered;
    } else if (query.status === "open") {
      stageFilter = { not: ClearanceStageDto.delivered };
    }
    return this.tenantPrisma.run((tx) =>
      tx.shipmentClearance.findMany({
        where: {
          coordinatorId: query.coordinator,
          deliveryLocation: query.deliveryLocation,
          stage: stageFilter,
        },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const clearance = await this.tenantPrisma.run((tx) => this.findDetail(tx, id));
    if (!clearance) {
      throw new NotFoundException("Shipment clearance not found");
    }
    return clearance;
  }

  async create(dto: CreateShipmentClearanceDto) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const clearance = await tx.shipmentClearance.create({
        data: {
          tenantId,
          caseFileId: dto.caseFileId,
          afsNumber: dto.afsNumber,
          shippingFileNumber: dto.shippingFileNumber,
          poNumber: dto.poNumber,
          coordinatorId: dto.coordinatorId,
          awbBlNumber: dto.awbBlNumber,
          pieceCount: dto.pieceCount,
          containerCount20: dto.containerCount20 ?? 0,
          containerCount40: dto.containerCount40 ?? 0,
          weightKg: dto.weightKg,
          modeOfTransport: dto.modeOfTransport,
          deliveryLocation: dto.deliveryLocation,
          stage: "afs_received",
          dateAfsReceived: new Date(),
        },
      });
      await tx.clearanceStageHistory.create({
        data: {
          tenantId,
          shipmentClearanceId: clearance.id,
          fromStage: null,
          toStage: "afs_received",
          changedBy: userId,
        },
      });
      return this.findDetail(tx, clearance.id);
    });
  }

  async advanceStage(id: string) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const clearance = await this.requireClearance(tx, id);
      const currentIndex = STAGE_ORDER.indexOf(clearance.stage as ClearanceStageDto);
      if (currentIndex === STAGE_ORDER.length - 1) {
        throw new BadRequestException("Shipment is already delivered");
      }
      const nextStage = STAGE_ORDER[currentIndex + 1];
      await tx.shipmentClearance.update({
        where: { id },
        data: { stage: nextStage, [STAGE_DATE_FIELD[nextStage]]: new Date() },
      });
      await tx.clearanceStageHistory.create({
        data: { tenantId, shipmentClearanceId: id, fromStage: clearance.stage, toStage: nextStage, changedBy: userId },
      });
      return this.findDetail(tx, id);
    });
  }

  async markDeliveredOverride(id: string, dto: MarkDeliveredOverrideDto) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const clearance = await this.requireClearance(tx, id);
      const currentIndex = STAGE_ORDER.indexOf(clearance.stage as ClearanceStageDto);
      const examinationIndex = STAGE_ORDER.indexOf(ClearanceStageDto.examination);
      if (currentIndex >= examinationIndex) {
        throw new BadRequestException(
          "Shipment has already passed Examination; use the normal advance-stage action",
        );
      }
      await tx.shipmentClearance.update({
        where: { id },
        data: { stage: "delivered", dateDelivered: new Date() },
      });
      await tx.clearanceStageHistory.create({
        data: {
          tenantId,
          shipmentClearanceId: id,
          fromStage: clearance.stage,
          toStage: "delivered",
          changedBy: userId,
          overrideReason: dto.reason,
        },
      });
      return this.findDetail(tx, id);
    });
  }

  async correctStageDate(id: string, dto: CorrectStageDateDto) {
    const { tenantId, userId, role } = getRequestContext();
    if (role !== "manager" && role !== "admin") {
      throw new ForbiddenException("Only a Shipment Manager can correct a stage date");
    }
    return this.tenantPrisma.run(async (tx) => {
      const clearance = await this.requireClearance(tx, id);
      const dateField = STAGE_DATE_FIELD[dto.stage];
      const oldDate = (clearance as unknown as Record<string, Date | null>)[dateField];
      const newDate = new Date(dto.newDate);
      await tx.shipmentClearance.update({ where: { id }, data: { [dateField]: newDate } });
      await tx.clearanceStageHistory.create({
        data: {
          tenantId,
          shipmentClearanceId: id,
          fromStage: dto.stage,
          toStage: dto.stage,
          changedBy: userId,
          overrideReason: `Corrected ${dto.stage} date from ${oldDate?.toISOString() ?? "unset"} to ${newDate.toISOString()}: ${dto.reason}`,
        },
      });
      return this.findDetail(tx, id);
    });
  }

  async addRemark(id: string, dto: AddRemarkDto) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      await this.requireClearance(tx, id);
      await tx.shipmentStatusRemark.create({
        data: { tenantId, shipmentClearanceId: id, remark: dto.remark, userId },
      });
      return this.findDetail(tx, id);
    });
  }

  async listDebitNotes(id: string) {
    await this.getById(id);
    return this.tenantPrisma.run((tx) =>
      tx.shipmentDebitNote.findMany({ where: { shipmentClearanceId: id }, orderBy: { createdAt: "desc" } }),
    );
  }

  async createDebitNote(id: string, dto: CreateDebitNoteDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      await this.requireClearance(tx, id);
      return tx.shipmentDebitNote.create({
        data: {
          tenantId,
          shipmentClearanceId: id,
          dnReference: dto.dnReference,
          amount: dto.amount,
          currency: dto.currency,
          draftDnIssuedDate: dto.draftDnIssuedDate ? new Date(dto.draftDnIssuedDate) : undefined,
          incorporationLetterReceivedDate: dto.incorporationLetterReceivedDate
            ? new Date(dto.incorporationLetterReceivedDate)
            : undefined,
          dnAssessmentReceivedDate: dto.dnAssessmentReceivedDate ? new Date(dto.dnAssessmentReceivedDate) : undefined,
          dnAdviceSentDate: dto.dnAdviceSentDate ? new Date(dto.dnAdviceSentDate) : undefined,
          dnPaidDate: dto.dnPaidDate ? new Date(dto.dnPaidDate) : undefined,
          notes: dto.notes,
        },
      });
    });
  }

  private async requireClearance(tx: PrismaClient, id: string) {
    const clearance = await tx.shipmentClearance.findUnique({ where: { id } });
    if (!clearance) {
      throw new NotFoundException("Shipment clearance not found");
    }
    return clearance;
  }

  private findDetail(tx: PrismaClient, id: string) {
    return tx.shipmentClearance.findUnique({ where: { id }, include: clearanceDetailInclude });
  }
}
