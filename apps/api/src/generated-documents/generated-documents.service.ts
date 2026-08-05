import { Injectable, NotFoundException } from "@nestjs/common";
import { Queue } from "bullmq";
import { DOCUMENT_GENERATION_QUEUE, DocumentGenerationJobData } from "@wrabase/jobs";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { getRedisConnection } from "../common/redis";
import { GenerateDocumentDto } from "./dto/generate-document.dto";

@Injectable()
export class GeneratedDocumentsService {
  private queue?: Queue<DocumentGenerationJobData>;

  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  private getQueue(): Queue<DocumentGenerationJobData> {
    if (!this.queue) {
      this.queue = new Queue(DOCUMENT_GENERATION_QUEUE, { connection: getRedisConnection() });
    }
    return this.queue;
  }

  async requestGeneration(caseFileId: string, dto: GenerateDocumentDto) {
    const { tenantId, userId } = getRequestContext();
    const caseFile = await this.tenantPrisma.run((tx) => tx.caseFile.findUnique({ where: { id: caseFileId } }));
    if (!caseFile) {
      throw new NotFoundException("Case not found");
    }

    const jobData: DocumentGenerationJobData = {
      tenantId,
      caseFileId,
      type: dto.type,
      requestedBy: userId,
      workInstructionId: dto.workInstructionId,
      purchaseOrderId: dto.purchaseOrderId,
    };
    const job = await this.getQueue().add(dto.type, jobData);
    return { status: "queued", jobId: job.id };
  }

  list(caseFileId: string) {
    return this.tenantPrisma.run((tx) =>
      tx.generatedDocument.findMany({ where: { caseFileId }, orderBy: { generatedAt: "desc" } }),
    );
  }
}
