import { PrismaClient } from "@wrabase/db";
import { ApproverResolutionTypeDto } from "../common/enums";

export interface ApproverMatchContext {
  departmentId: string | null;
  requesterUserId: string | null;
  callerUserId: string;
  callerRole: string;
}

export interface ApproverMatchResult {
  authorized: boolean;
  matchedTypes: Set<ApproverResolutionTypeDto>;
}

export async function resolveApproverMatch(
  tx: PrismaClient,
  approvers: { resolutionType: string; userId: string | null }[],
  ctx: ApproverMatchContext,
): Promise<ApproverMatchResult> {
  const matchedTypes = new Set<ApproverResolutionTypeDto>();

  if (ctx.callerRole === "admin") {
    return { authorized: true, matchedTypes };
  }

  for (const approver of approvers) {
    if (approver.resolutionType === ApproverResolutionTypeDto.named_user) {
      if (approver.userId === ctx.callerUserId) {
        matchedTypes.add(ApproverResolutionTypeDto.named_user);
      }
      continue;
    }

    if (approver.resolutionType === ApproverResolutionTypeDto.department_manager) {
      if (!ctx.departmentId) {
        continue;
      }
      const department = await tx.department.findUnique({ where: { id: ctx.departmentId } });
      if (department?.managerUserId === ctx.callerUserId) {
        matchedTypes.add(ApproverResolutionTypeDto.department_manager);
      }
      continue;
    }

    if (approver.resolutionType === ApproverResolutionTypeDto.administrative_supervisor) {
      if (!ctx.requesterUserId) {
        continue;
      }
      const requester = await tx.appUser.findUnique({ where: { id: ctx.requesterUserId } });
      if (requester?.administrativeSupervisorId === ctx.callerUserId) {
        matchedTypes.add(ApproverResolutionTypeDto.administrative_supervisor);
      }
    }
  }

  return { authorized: matchedTypes.size > 0, matchedTypes };
}
