import { Injectable } from "@nestjs/common";
import { PrismaClient, withTenant, withPlatformSupport } from "@wrabase/db";
import { getRequestContext } from "../common/request-context";

@Injectable()
export class TenantPrismaService {
  async run<T>(fn: (tx: PrismaClient) => Promise<T>): Promise<T> {
    const { tenantId } = getRequestContext();
    return withTenant(tenantId, fn);
  }

  async runAsPlatform<T>(fn: (tx: PrismaClient) => Promise<T>): Promise<T> {
    return withPlatformSupport(fn);
  }
}
