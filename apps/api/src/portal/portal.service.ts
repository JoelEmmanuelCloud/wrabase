import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@wrabase/db";
import { R2NotConfiguredError, R2Storage } from "@wrabase/storage";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { StorageReportService } from "../storage-report/storage-report.service";
import { generateRootCode } from "../cases/case-numbering";
import { CreatePortalRequestDto } from "./dto/create-portal-request.dto";
import { PortalStorageReportQueryDto } from "./dto/portal-storage-report-query.dto";

const shipmentInclude = {
  carrier: true,
  shipmentGroup: true,
  dispatchAudits: { orderBy: { createdAt: "asc" as const } },
};

const caseListSelect = {
  id: true,
  code: true,
  businessLine: true,
  memoType: true,
  state: true,
  createdAt: true,
  currentStage: { select: { sequence: true, stageType: true } },
};

@Injectable()
export class PortalService {
  private storageClient?: R2Storage;

  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly storageReportService: StorageReportService,
  ) {}

  private storage(): R2Storage {
    if (!this.storageClient) {
      try {
        this.storageClient = new R2Storage();
      } catch (error) {
        if (error instanceof R2NotConfiguredError) {
          throw new ServiceUnavailableException(error.message);
        }
        throw error;
      }
    }
    return this.storageClient;
  }

  async me() {
    const { tenantId, tenantCustomerId, tenantCustomerUserId } = this.requirePortalContext();
    return this.tenantPrisma.run(async (tx) => {
      const [tenant, tenantCustomer, tenantCustomerUser] = await Promise.all([
        tx.tenant.findUnique({ where: { id: tenantId }, select: { id: true, name: true, slug: true, baseCurrency: true } }),
        tx.tenantCustomer.findUnique({ where: { id: tenantCustomerId } }),
        tx.tenantCustomerUser.findUnique({ where: { id: tenantCustomerUserId } }),
      ]);
      return { tenant, tenantCustomer, tenantCustomerUser };
    });
  }

  listShipments() {
    const { tenantCustomerId } = this.requirePortalContext();
    return this.tenantPrisma.run((tx) =>
      tx.picking.findMany({
        where: { tenantCustomerId },
        include: shipmentInclude,
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getShipmentById(id: string) {
    const { tenantCustomerId } = this.requirePortalContext();
    const picking = await this.tenantPrisma.run((tx) =>
      tx.picking.findUnique({ where: { id }, include: shipmentInclude }),
    );
    if (!picking || picking.tenantCustomerId !== tenantCustomerId) {
      throw new NotFoundException("Shipment not found");
    }
    return picking;
  }

  listStock() {
    const { tenantCustomerId } = this.requirePortalContext();
    return this.tenantPrisma.run((tx) =>
      tx.storedItem.findMany({
        where: { tenantCustomerId, dispatchedAt: null },
        include: { location: true },
        orderBy: { receivedAt: "desc" },
      }),
    );
  }

  storageReport(query: PortalStorageReportQueryDto) {
    const { tenantCustomerId } = this.requirePortalContext();
    return this.storageReportService.generate({ customer: tenantCustomerId, from: query.from, to: query.to });
  }

  listInvoices() {
    const { tenantCustomerId } = this.requirePortalContext();
    return this.tenantPrisma.run((tx) =>
      tx.invoice.findMany({
        where: { tenantCustomerId },
        include: { payments: true },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  listCases() {
    const { tenantCustomerId } = this.requirePortalContext();
    return this.tenantPrisma.run((tx) =>
      tx.caseFile.findMany({
        where: { tenantCustomerId },
        select: caseListSelect,
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  listRequestTemplates() {
    return this.tenantPrisma.run((tx) =>
      tx.workflowTemplate.findMany({
        where: { active: true },
        select: { id: true, name: true, businessLine: true, memoType: true },
        orderBy: { name: "asc" },
      }),
    );
  }

  async createRequest(dto: CreatePortalRequestDto) {
    const { tenantId, tenantCustomerId, tenantCustomerUserId } = this.requirePortalContext();
    return this.tenantPrisma.run(async (tx: PrismaClient) => {
      const template = await tx.workflowTemplate.findUnique({ where: { id: dto.templateId } });
      if (!template || !template.active) {
        throw new BadRequestException("Workflow template not found or inactive");
      }
      const firstStage = await tx.stage.findFirst({
        where: { templateId: template.id },
        orderBy: { sequence: "asc" },
      });
      if (!firstStage) {
        throw new BadRequestException("Workflow template has no stages configured");
      }

      const department = template.departmentId
        ? await tx.department.findUnique({ where: { id: template.departmentId } })
        : null;
      const code = await generateRootCode(tx, tenantId, template, department);

      const caseFile = await tx.caseFile.create({
        data: {
          tenantId,
          code,
          templateId: template.id,
          currentStageId: firstStage.id,
          departmentId: template.departmentId,
          tenantCustomerId,
          portalRequesterId: tenantCustomerUserId,
          originatedByPortal: true,
          businessLine: template.businessLine,
          memoType: template.memoType,
          state: "in_progress",
        },
      });

      const gates = (firstStage.gates ?? {}) as { budgetFreezeOnEntry?: boolean };
      if (gates.budgetFreezeOnEntry) {
        await tx.caseFile.update({ where: { id: caseFile.id }, data: { budgetFrozen: true } });
      }
      await tx.stageInstance.create({ data: { tenantId, caseFileId: caseFile.id, stageId: firstStage.id } });

      if (dto.consignmentDetail) {
        await tx.consignmentDetail.create({
          data: {
            tenantId,
            caseFileId: caseFile.id,
            businessLine: template.businessLine,
            detail: dto.consignmentDetail as Prisma.InputJsonValue,
          },
        });
      }

      for (const line of dto.requestLines ?? []) {
        await tx.requestLine.create({
          data: { tenantId, caseFileId: caseFile.id, description: line.description, qtyRequested: line.qtyRequested },
        });
      }

      return tx.caseFile.findUnique({ where: { id: caseFile.id }, select: caseListSelect });
    });
  }

  listDocuments() {
    const { tenantCustomerId } = this.requirePortalContext();
    return this.tenantPrisma.run(async (tx) => {
      const [documents, generatedDocuments] = await Promise.all([
        tx.document.findMany({
          where: { caseFile: { tenantCustomerId } },
          include: { caseFile: { select: { id: true, code: true } } },
          orderBy: { uploadedAt: "desc" },
        }),
        tx.generatedDocument.findMany({
          where: { caseFile: { tenantCustomerId } },
          include: { caseFile: { select: { id: true, code: true } } },
          orderBy: { generatedAt: "desc" },
        }),
      ]);

      return [
        ...documents.map((doc) => ({
          id: `doc:${doc.id}`,
          kind: "uploaded" as const,
          fileName: doc.fileName,
          category: doc.category,
          caseFile: doc.caseFile,
          date: doc.uploadedAt,
        })),
        ...generatedDocuments.map((doc) => ({
          id: `gen:${doc.id}`,
          kind: "generated" as const,
          fileName: `${doc.type}.pdf`,
          category: doc.type,
          caseFile: doc.caseFile,
          date: doc.generatedAt,
        })),
      ].sort((a, b) => b.date.getTime() - a.date.getTime());
    });
  }

  async getDocumentDownloadUrl(compositeId: string) {
    const { tenantCustomerId } = this.requirePortalContext();
    const [prefix, id] = compositeId.split(":");
    if (!id || (prefix !== "doc" && prefix !== "gen")) {
      throw new NotFoundException("Document not found");
    }

    return this.tenantPrisma.run(async (tx) => {
      if (prefix === "doc") {
        const document = await tx.document.findUnique({ where: { id }, include: { caseFile: true } });
        if (!document || document.caseFile?.tenantCustomerId !== tenantCustomerId) {
          throw new NotFoundException("Document not found");
        }
        const url = await this.storage().getSignedDownloadUrl(document.r2Key);
        return { url, fileName: document.fileName };
      }

      const generated = await tx.generatedDocument.findUnique({ where: { id }, include: { caseFile: true } });
      if (!generated || generated.caseFile?.tenantCustomerId !== tenantCustomerId) {
        throw new NotFoundException("Document not found");
      }
      const url = await this.storage().getSignedDownloadUrl(generated.r2Key);
      return { url, fileName: `${generated.type}.pdf` };
    });
  }

  private requirePortalContext() {
    const { tenantId, tenantCustomerId, tenantCustomerUserId } = getRequestContext();
    if (!tenantCustomerId || !tenantCustomerUserId) {
      throw new ForbiddenException("Portal context is missing from this request");
    }
    return { tenantId, tenantCustomerId, tenantCustomerUserId };
  }
}
