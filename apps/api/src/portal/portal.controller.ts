import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { PortalService } from "./portal.service";
import { CreatePortalRequestDto } from "./dto/create-portal-request.dto";
import { PortalStorageReportQueryDto } from "./dto/portal-storage-report-query.dto";

@Controller("portal")
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Get("me")
  me() {
    return this.portalService.me();
  }

  @Get("shipments")
  listShipments() {
    return this.portalService.listShipments();
  }

  @Get("shipments/:id")
  getShipmentById(@Param("id", ParseUUIDPipe) id: string) {
    return this.portalService.getShipmentById(id);
  }

  @Get("stock")
  listStock() {
    return this.portalService.listStock();
  }

  @Get("storage-report")
  storageReport(@Query() query: PortalStorageReportQueryDto) {
    return this.portalService.storageReport(query);
  }

  @Get("invoices")
  listInvoices() {
    return this.portalService.listInvoices();
  }

  @Get("cases")
  listCases() {
    return this.portalService.listCases();
  }

  @Get("request-templates")
  listRequestTemplates() {
    return this.portalService.listRequestTemplates();
  }

  @Post("requests")
  createRequest(@Body() dto: CreatePortalRequestDto) {
    return this.portalService.createRequest(dto);
  }

  @Get("documents")
  listDocuments() {
    return this.portalService.listDocuments();
  }

  @Get("documents/:id/download")
  getDocumentDownloadUrl(@Param("id") id: string) {
    return this.portalService.getDocumentDownloadUrl(id);
  }
}
