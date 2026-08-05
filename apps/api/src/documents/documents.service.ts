import { Injectable, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { R2NotConfiguredError, R2Storage, tenantScopedKey } from "@wrabase/storage";
import { randomUUID } from "node:crypto";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateDocumentDto, CreateFolderDto, RequestUploadUrlDto, SetRecurrenceDto } from "./dto/document.dto";

@Injectable()
export class DocumentsService {
  private storageClient?: R2Storage;

  constructor(private readonly tenantPrisma: TenantPrismaService) {}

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

  async listFolders(caseFileId: string) {
    await this.requireCase(caseFileId);
    return this.tenantPrisma.run((tx) =>
      tx.documentFolder.findMany({ where: { caseFileId }, orderBy: { name: "asc" } }),
    );
  }

  async createFolder(caseFileId: string, dto: CreateFolderDto) {
    const { tenantId } = getRequestContext();
    await this.requireCase(caseFileId);
    return this.tenantPrisma.run((tx) =>
      tx.documentFolder.create({
        data: { tenantId, caseFileId, name: dto.name, parentFolderId: dto.parentFolderId },
      }),
    );
  }

  async setRecurrence(folderId: string, dto: SetRecurrenceDto) {
    return this.tenantPrisma.run(async (tx) => {
      const folder = await tx.documentFolder.findUnique({ where: { id: folderId } });
      if (!folder) {
        throw new NotFoundException("Document folder not found");
      }
      const existing = (folder.recurrence as Record<string, unknown> | null) ?? {};
      return tx.documentFolder.update({
        where: { id: folderId },
        data: {
          recurrence: {
            intervalDays: dto.intervalDays,
            periodType: dto.periodType,
            maxSubmissionWindowDays: dto.maxSubmissionWindowDays,
            failedCount: existing.failedCount ?? 0,
            successCount: existing.successCount ?? 0,
            successRatingPct: existing.successRatingPct ?? 100,
            lastCheckedAt: existing.lastCheckedAt ?? null,
          },
        },
      });
    });
  }

  async requestUploadUrl(caseFileId: string, dto: RequestUploadUrlDto) {
    const { tenantId } = getRequestContext();
    const caseFile = await this.requireCase(caseFileId);
    const key = tenantScopedKey(tenantId, "cases", caseFile.id, `${randomUUID()}-${dto.fileName}`);
    const uploadUrl = await this.storage().getSignedUploadUrl(key, dto.contentType);
    return { uploadUrl, r2Key: key };
  }

  async listDocuments(caseFileId: string) {
    await this.requireCase(caseFileId);
    return this.tenantPrisma.run((tx) =>
      tx.document.findMany({ where: { caseFileId }, orderBy: { uploadedAt: "desc" } }),
    );
  }

  async createDocument(caseFileId: string, dto: CreateDocumentDto) {
    const { tenantId } = getRequestContext();
    const caseFile = await this.requireCase(caseFileId);
    return this.tenantPrisma.run(async (tx) => {
      let folderId = dto.folderId;
      if (!folderId) {
        const rootFolder =
          (await tx.documentFolder.findFirst({ where: { caseFileId, parentFolderId: null } })) ??
          (await tx.documentFolder.create({ data: { tenantId, caseFileId, name: caseFile.code } }));
        folderId = rootFolder.id;
      }
      return tx.document.create({
        data: {
          tenantId,
          caseFileId,
          folderId,
          r2Key: dto.r2Key,
          fileName: dto.fileName,
          category: dto.category ?? "other",
        },
      });
    });
  }

  async getDownloadUrl(documentId: string) {
    const document = await this.tenantPrisma.run((tx) => tx.document.findUnique({ where: { id: documentId } }));
    if (!document) {
      throw new NotFoundException("Document not found");
    }
    const url = await this.storage().getSignedDownloadUrl(document.r2Key);
    return { url, fileName: document.fileName };
  }

  private async requireCase(caseFileId: string) {
    return this.tenantPrisma.run(async (tx: PrismaClient) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      return caseFile;
    });
  }
}
