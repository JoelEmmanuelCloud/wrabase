import { PrismaClient } from "@wrabase/db";

export async function generateRootCode(
  tx: PrismaClient,
  tenantId: string,
  template: { departmentId: string | null; businessLine: string },
  department: { prefixCode: string | null; suffixCode: string | null } | null,
): Promise<string> {
  const prefix = department?.prefixCode ?? template.businessLine.slice(0, 3).toUpperCase();
  const suffix = department?.suffixCode ?? "";
  const scopeKey = `case-seq:${tenantId}:${template.departmentId ?? template.businessLine}`;
  await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(hashtext($1))`, scopeKey);

  const count = await tx.caseFile.count({
    where: template.departmentId
      ? { tenantId, parentCaseId: null, departmentId: template.departmentId }
      : { tenantId, parentCaseId: null, departmentId: null, businessLine: template.businessLine as never },
  });
  const sequence = count + 1;
  return `${prefix}${String(sequence).padStart(4, "0")}${suffix}-00`;
}

export async function generateChildCode(
  tx: PrismaClient,
  tenantId: string,
  parent: { id: string; code: string },
): Promise<string> {
  await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(hashtext($1))`, `case-child-seq:${parent.id}`);

  const childCount = await tx.caseFile.count({ where: { tenantId, parentCaseId: parent.id } });
  const childIndex = childCount + 1;
  const base = parent.code.replace(/-\d{2}$/, "");
  return `${base}-${String(childIndex).padStart(2, "0")}`;
}
