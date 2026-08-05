import QRCode from "qrcode";
import { PrismaClient } from "@wrabase/db";
import { renderPdf } from "./render-pdf";

async function renderCaseHeader(doc: PDFKit.PDFDocument, title: string, caseFile: { code: string; businessLine: string; memoType: string }) {
  doc.fontSize(20).text(title, { align: "center" });
  doc.moveDown();
  doc.fontSize(11);
  doc.text(`File Number: ${caseFile.code}`);
  doc.text(`Business Line: ${caseFile.businessLine}`);
  doc.text(`Memo Type: ${caseFile.memoType}`);
  doc.moveDown();
}

export async function renderWaybill(tx: PrismaClient, caseFileId: string): Promise<{ pdf: Buffer; qrPayload?: string }> {
  const caseFile = await tx.caseFile.findUniqueOrThrow({
    where: { id: caseFileId },
    include: { requesterUser: true, portalRequester: true, tenantCustomer: true, branch: true },
  });
  const pdf = await renderPdf((doc) => {
    void renderCaseHeader(doc, "Waybill", caseFile);
    doc.text(`Requester: ${caseFile.requesterUser?.name ?? caseFile.portalRequester?.email ?? "N/A"}`);
    doc.text(`Customer: ${caseFile.tenantCustomer?.name ?? "N/A"}`);
    doc.text(`Branch: ${caseFile.branch?.name ?? "N/A"}`);
    doc.text(`BL Number: ${caseFile.blNumber ?? "N/A"}`);
  });
  return { pdf };
}

export async function renderWorkInstruction(
  tx: PrismaClient,
  caseFileId: string,
  workInstructionId: string | undefined,
): Promise<{ pdf: Buffer }> {
  const caseFile = await tx.caseFile.findUniqueOrThrow({ where: { id: caseFileId } });
  const workInstruction = workInstructionId
    ? await tx.workInstruction.findUniqueOrThrow({
        where: { id: workInstructionId },
        include: { lines: { orderBy: { sequence: "asc" } } },
      })
    : await tx.workInstruction.findFirstOrThrow({
        where: { caseFileId },
        include: { lines: { orderBy: { sequence: "asc" } } },
        orderBy: { createdAt: "desc" },
      });

  const pdf = await renderPdf((doc) => {
    void renderCaseHeader(doc, "Work Instruction", caseFile);
    doc.text(`Work Order Code: ${workInstruction.workOrderCode ?? "N/A"}`);
    doc.moveDown();
    doc.text(workInstruction.description.replace(/<[^>]+>/g, ""));
    doc.moveDown();
    doc.fontSize(12).text("Work Price Items", { underline: true });
    doc.fontSize(10);
    for (const line of workInstruction.lines) {
      doc.text(
        `${line.sequence}. ${line.item} — ${line.workPrice} (${line.referenceAgreement ?? "-"} / ${line.poOrQuoteNumber ?? "-"})`,
      );
    }
    doc.moveDown();
    doc.fontSize(12).text(`Total Work Price: ${workInstruction.totalWorkPrice}`);
  });
  return { pdf };
}

export async function renderPoBill(
  tx: PrismaClient,
  caseFileId: string,
  purchaseOrderId: string | undefined,
): Promise<{ pdf: Buffer }> {
  const caseFile = await tx.caseFile.findUniqueOrThrow({ where: { id: caseFileId } });
  const purchaseOrder = purchaseOrderId
    ? await tx.purchaseOrder.findUniqueOrThrow({ where: { id: purchaseOrderId }, include: { vendor: true } })
    : await tx.purchaseOrder.findFirstOrThrow({
        where: { caseFileId },
        include: { vendor: true },
        orderBy: { createdAt: "desc" },
      });

  const pdf = await renderPdf((doc) => {
    void renderCaseHeader(doc, "Purchase Order Bill", caseFile);
    doc.text(`Vendor: ${purchaseOrder.vendor.name}`);
    doc.text(`Amount: ${purchaseOrder.amount} ${purchaseOrder.currency}`);
    doc.text(`State: ${purchaseOrder.state}`);
    doc.text(`Manager Signed: ${purchaseOrder.managerSignedOn?.toISOString() ?? "Not yet"}`);
    doc.text(`Requester Signed: ${purchaseOrder.requesterSignedOn?.toISOString() ?? "Not yet"}`);
  });
  return { pdf };
}

export async function renderGatePass(
  tx: PrismaClient,
  caseFileId: string,
  webAppUrl: string,
): Promise<{ pdf: Buffer; qrPayload: string }> {
  const caseFile = await tx.caseFile.findUniqueOrThrow({
    where: { id: caseFileId },
    include: { tenantCustomer: true },
  });
  const qrPayload = `${webAppUrl}/portal/gate-pass/${caseFile.id}`;
  const qrPngBuffer = await QRCode.toBuffer(qrPayload, { type: "png", width: 200 });

  const pdf = await renderPdf((doc) => {
    void renderCaseHeader(doc, "Gate Pass", caseFile);
    doc.text(`Customer: ${caseFile.tenantCustomer?.name ?? "N/A"}`);
    doc.moveDown();
    doc.image(qrPngBuffer, { fit: [150, 150], align: "center" });
  });
  return { pdf, qrPayload };
}

export async function renderApprovalPrint(tx: PrismaClient, caseFileId: string): Promise<{ pdf: Buffer }> {
  const caseFile = await tx.caseFile.findUniqueOrThrow({
    where: { id: caseFileId },
    include: { managerSignedByUser: true, requesterSignedByUser: true },
  });

  const pdf = await renderPdf((doc) => {
    void renderCaseHeader(doc, "Approval Print", caseFile);
    doc.moveDown();
    doc.fontSize(12).text("Signatures", { underline: true });
    doc.fontSize(10);
    doc.text(
      caseFile.managerSignedByUser
        ? `Manager: ${caseFile.managerSignedByUser.name} — signed ${caseFile.managerSignedOn?.toISOString()}`
        : "Manager: not yet signed",
    );
    doc.text(
      caseFile.requesterSignedByUser
        ? `Requester: ${caseFile.requesterSignedByUser.name} — signed ${caseFile.requesterSignedOn?.toISOString()}`
        : "Requester: not yet signed",
    );
  });
  return { pdf };
}
