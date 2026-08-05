import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { R2Storage } from "@wrabase/storage";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { GraphExportClient } from "./graph-client";
import { BulkExportDto, PutDocumentSyncConfigDto } from "./dto/document-sync.dto";

@Injectable()
export class DocumentSyncService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async getConfig() {
    const config = await this.tenantPrisma.run((tx) => tx.sharePointExportConfig.findFirst({ where: { active: true } }));
    if (!config) {
      return null;
    }
    return { ...config, clientSecret: this.maskSecret(config.clientSecret) };
  }

  async putConfig(dto: PutDocumentSyncConfigDto) {
    this.requireExportAdministrator();
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      await tx.sharePointExportConfig.updateMany({ where: { active: true }, data: { active: false } });
      const created = await tx.sharePointExportConfig.create({
        data: {
          tenantId,
          azureTenantId: dto.azureTenantId,
          clientId: dto.clientId,
          clientSecret: dto.clientSecret,
          siteHostname: dto.siteHostname,
          sitePath: dto.sitePath,
          driveName: dto.driveName,
          active: true,
        },
      });
      return { ...created, clientSecret: this.maskSecret(created.clientSecret) };
    });
  }

  async exportCase(caseFileId: string) {
    this.requireExportAdministrator();
    const { userId } = getRequestContext();
    return this.tenantPrisma.run((tx) => this.performExport(tx, caseFileId, userId));
  }

  async bulkExport(dto: BulkExportDto) {
    this.requireExportAdministrator();
    const { userId } = getRequestContext();
    const results = [];
    for (const caseFileId of dto.caseIds) {
      const result = await this.tenantPrisma.run((tx) => this.performExport(tx, caseFileId, userId));
      results.push(result);
    }
    return results;
  }

  listLog(caseFileId?: string) {
    return this.tenantPrisma.run((tx) =>
      tx.documentExportLog.findMany({ where: { caseFileId }, orderBy: { exportDate: "desc" } }),
    );
  }

  private async performExport(tx: PrismaClient, caseFileId: string, userId: string) {
    const { tenantId } = getRequestContext();
    const caseFile = await tx.caseFile.findUnique({ where: { id: caseFileId } });
    if (!caseFile) {
      throw new NotFoundException("Case not found");
    }
    const config = await tx.sharePointExportConfig.findFirst({ where: { active: true } });
    if (!config) {
      throw new BadRequestException("No active SharePoint export configuration for this tenant");
    }
    const documents = await tx.document.findMany({ where: { caseFileId } });

    try {
      const storage = new R2Storage();
      const files = await Promise.all(
        documents.map(async (document) => ({
          fileName: document.fileName,
          content: await storage.download(document.r2Key),
        })),
      );
      const client = new GraphExportClient({
        azureTenantId: config.azureTenantId,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
        siteHostname: config.siteHostname,
        sitePath: config.sitePath,
        driveName: config.driveName,
      });
      await client.uploadCaseFolder(caseFile.code, files);

      return tx.documentExportLog.create({
        data: {
          tenantId,
          userId,
          caseFileId,
          destination: `${config.siteHostname}${config.sitePath}/${config.driveName}/${caseFile.code}`,
          documentCount: documents.length,
          status: "success",
        },
      });
    } catch (error) {
      return tx.documentExportLog.create({
        data: {
          tenantId,
          userId,
          caseFileId,
          destination: `${config.siteHostname}${config.sitePath}/${config.driveName}/${caseFile.code}`,
          documentCount: documents.length,
          status: "failed",
          errorMessage: (error as Error).message,
        },
      });
    }
  }

  private requireExportAdministrator() {
    const { role } = getRequestContext();
    if (role !== "admin") {
      throw new ForbiddenException("Only a Document Export Administrator can perform this action");
    }
  }

  private maskSecret(secret: string): string {
    if (secret.length <= 4) {
      return "****";
    }
    return `${"*".repeat(secret.length - 4)}${secret.slice(-4)}`;
  }
}
