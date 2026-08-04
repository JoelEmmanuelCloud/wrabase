import { MiddlewareConsumer, Module, NestModule, RequestMethod } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { AuthMiddleware } from "./auth/auth.middleware";
import { HealthModule } from "./health/health.module";
import { TenantsModule } from "./tenants/tenants.module";
import { BranchesModule } from "./branches/branches.module";
import { DepartmentsModule } from "./departments/departments.module";
import { UsersModule } from "./users/users.module";
import { TenantCustomersModule } from "./tenant-customers/tenant-customers.module";
import { ApiKeysModule } from "./api-keys/api-keys.module";
import { SupportGrantsModule } from "./support-grants/support-grants.module";
import { WorkflowTemplatesModule } from "./workflow-templates/workflow-templates.module";
import { CasesModule } from "./cases/cases.module";
import { WorkInstructionsModule } from "./work-instructions/work-instructions.module";
import { LookupsModule } from "./lookups/lookups.module";
import { PaymentQueueModule } from "./payment-queue/payment-queue.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    HealthModule,
    TenantsModule,
    BranchesModule,
    DepartmentsModule,
    UsersModule,
    TenantCustomersModule,
    ApiKeysModule,
    SupportGrantsModule,
    WorkflowTemplatesModule,
    CasesModule,
    WorkInstructionsModule,
    LookupsModule,
    PaymentQueueModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthMiddleware)
      .exclude(
        { path: "health", method: RequestMethod.GET },
        { path: "auth/login", method: RequestMethod.GET },
        { path: "auth/callback", method: RequestMethod.GET },
        { path: "auth/logout", method: RequestMethod.GET },
        { path: "tenants", method: RequestMethod.POST },
        { path: "support-grants", method: RequestMethod.GET },
        { path: "support-grants", method: RequestMethod.POST },
        { path: "support-grants/:id", method: RequestMethod.DELETE },
      )
      .forRoutes("*");
  }
}
