import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query } from "@nestjs/common";
import { DocumentSyncService } from "./document-sync.service";
import { BulkExportDto, PutDocumentSyncConfigDto } from "./dto/document-sync.dto";

@Controller()
export class DocumentSyncController {
  constructor(private readonly documentSyncService: DocumentSyncService) {}

  @Get("document-sync/config")
  getConfig() {
    return this.documentSyncService.getConfig();
  }

  @Put("document-sync/config")
  putConfig(@Body() dto: PutDocumentSyncConfigDto) {
    return this.documentSyncService.putConfig(dto);
  }

  @Get("document-sync/log")
  listLog(@Query("caseFileId") caseFileId?: string) {
    return this.documentSyncService.listLog(caseFileId);
  }

  @Post("cases/:id/export-to-sharepoint")
  exportCase(@Param("id", ParseUUIDPipe) id: string) {
    return this.documentSyncService.exportCase(id);
  }

  @Post("cases/export-to-sharepoint")
  bulkExport(@Body() dto: BulkExportDto) {
    return this.documentSyncService.bulkExport(dto);
  }
}
