import { MiddlewareConsumer, Module, NestModule, RequestMethod } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { AuthMiddleware } from "./auth/auth.middleware";
import { PortalAuthMiddleware } from "./auth/portal-auth.middleware";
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
import { LocationsModule } from "./locations/locations.module";
import { NegativeStockPoliciesModule } from "./negative-stock-policies/negative-stock-policies.module";
import { PickingsModule } from "./pickings/pickings.module";
import { StockModule } from "./stock/stock.module";
import { DispatchAuditsModule } from "./dispatch-audits/dispatch-audits.module";
import { PutawayModule } from "./putaway/putaway.module";
import { ShipmentGroupsModule } from "./shipment-groups/shipment-groups.module";
import { PrepaidStorageModule } from "./prepaid-storage/prepaid-storage.module";
import { StorageBandsModule } from "./storage-bands/storage-bands.module";
import { StorageReportModule } from "./storage-report/storage-report.module";
import { WarehouseModule } from "./warehouse/warehouse.module";
import { ShipmentClearancesModule } from "./shipment-clearances/shipment-clearances.module";
import { FleetAssetsModule } from "./fleet-assets/fleet-assets.module";
import { FrameAgreementsModule } from "./frame-agreements/frame-agreements.module";
import { PurchaseOrdersModule } from "./purchase-orders/purchase-orders.module";
import { SaleOrdersModule } from "./sale-orders/sale-orders.module";
import { InvoicesModule } from "./invoices/invoices.module";
import { BillsModule } from "./bills/bills.module";
import { PaymentsModule } from "./payments/payments.module";
import { ProfitShareModule } from "./profit-share/profit-share.module";
import { StaffLoansModule } from "./staff-loans/staff-loans.module";
import { CashAdvancesModule } from "./cash-advances/cash-advances.module";
import { PaymentSchedulesModule } from "./payment-schedules/payment-schedules.module";
import { FxPolicyModule } from "./fx-policy/fx-policy.module";
import { AccountingExportModule } from "./accounting-export/accounting-export.module";
import { ReportsModule } from "./reports/reports.module";
import { PlatformBillingModule } from "./platform-billing/platform-billing.module";
import { RealtimeModule } from "./realtime/realtime.module";
import { DocumentsModule } from "./documents/documents.module";
import { GeneratedDocumentsModule } from "./generated-documents/generated-documents.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { DocumentSyncModule } from "./document-sync/document-sync.module";
import { PortalModule } from "./portal/portal.module";
import { PortalController } from "./portal/portal.controller";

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
    LocationsModule,
    NegativeStockPoliciesModule,
    PickingsModule,
    StockModule,
    DispatchAuditsModule,
    PutawayModule,
    ShipmentGroupsModule,
    PrepaidStorageModule,
    StorageBandsModule,
    StorageReportModule,
    WarehouseModule,
    ShipmentClearancesModule,
    FleetAssetsModule,
    FrameAgreementsModule,
    PurchaseOrdersModule,
    SaleOrdersModule,
    InvoicesModule,
    BillsModule,
    PaymentsModule,
    ProfitShareModule,
    StaffLoansModule,
    CashAdvancesModule,
    PaymentSchedulesModule,
    FxPolicyModule,
    AccountingExportModule,
    ReportsModule,
    PlatformBillingModule,
    RealtimeModule,
    DocumentsModule,
    GeneratedDocumentsModule,
    NotificationsModule,
    DocumentSyncModule,
    PortalModule,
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
        { path: "tenants", method: RequestMethod.GET },
        { path: "tenants", method: RequestMethod.POST },
        { path: "support-grants", method: RequestMethod.GET },
        { path: "support-grants", method: RequestMethod.POST },
        { path: "support-grants/:id", method: RequestMethod.DELETE },
        { path: "platform/(.*)", method: RequestMethod.ALL },
        { path: "portal/(.*)", method: RequestMethod.ALL },
      )
      .forRoutes("*");

    consumer.apply(PortalAuthMiddleware).forRoutes(PortalController);
  }
}
