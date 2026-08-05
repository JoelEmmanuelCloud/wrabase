import { Worker, type ConnectionOptions } from "bullmq";
import { withTenant } from "@wrabase/db";
import { R2Storage, tenantScopedKey } from "@wrabase/storage";
import { DOCUMENT_GENERATION_QUEUE, DocumentGenerationJobData, DocumentGenerationJobResult } from "@wrabase/jobs";
import { randomUUID } from "node:crypto";
import {
  renderApprovalPrint,
  renderGatePass,
  renderPoBill,
  renderWaybill,
  renderWorkInstruction,
} from "../pdf/document-renderers";

export function createDocumentGenerationWorker(connection: ConnectionOptions): Worker {
  return new Worker<DocumentGenerationJobData, DocumentGenerationJobResult>(
    DOCUMENT_GENERATION_QUEUE,
    async (job) => {
      const { tenantId, caseFileId, type, workInstructionId, purchaseOrderId } = job.data;

      return withTenant(tenantId, async (tx) => {
        let pdf: Buffer;
        let qrPayload: string | undefined;

        switch (type) {
          case "waybill": {
            const result = await renderWaybill(tx, caseFileId);
            pdf = result.pdf;
            break;
          }
          case "work_instruction": {
            const result = await renderWorkInstruction(tx, caseFileId, workInstructionId);
            pdf = result.pdf;
            break;
          }
          case "po_bill": {
            const result = await renderPoBill(tx, caseFileId, purchaseOrderId);
            pdf = result.pdf;
            break;
          }
          case "gate_pass": {
            const result = await renderGatePass(tx, caseFileId, process.env.WEB_APP_URL ?? "http://localhost:3000");
            pdf = result.pdf;
            qrPayload = result.qrPayload;
            break;
          }
          case "approval_print": {
            const result = await renderApprovalPrint(tx, caseFileId);
            pdf = result.pdf;
            break;
          }
          default:
            throw new Error(`Unsupported generated document type: ${type as string}`);
        }

        const storage = new R2Storage();
        const key = tenantScopedKey(tenantId, "generated-documents", caseFileId, `${randomUUID()}-${type}.pdf`);
        await storage.upload(key, pdf, "application/pdf");

        const generatedDocument = await tx.generatedDocument.create({
          data: { tenantId, type, caseFileId, r2Key: key, qrPayload },
        });

        return {
          generatedDocumentId: generatedDocument.id,
          tenantId,
          caseFileId,
          type,
        };
      });
    },
    { connection },
  );
}
