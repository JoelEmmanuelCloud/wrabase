import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { DocumentsService } from "./documents.service";
import { CreateDocumentDto, CreateFolderDto, RequestUploadUrlDto, SetRecurrenceDto } from "./dto/document.dto";

@Controller()
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Get("cases/:caseId/document-folders")
  listFolders(@Param("caseId", ParseUUIDPipe) caseId: string) {
    return this.documentsService.listFolders(caseId);
  }

  @Post("cases/:caseId/document-folders")
  createFolder(@Param("caseId", ParseUUIDPipe) caseId: string, @Body() dto: CreateFolderDto) {
    return this.documentsService.createFolder(caseId, dto);
  }

  @Put("document-folders/:id/recurrence")
  setRecurrence(@Param("id", ParseUUIDPipe) id: string, @Body() dto: SetRecurrenceDto) {
    return this.documentsService.setRecurrence(id, dto);
  }

  @Post("cases/:caseId/documents/upload-url")
  requestUploadUrl(@Param("caseId", ParseUUIDPipe) caseId: string, @Body() dto: RequestUploadUrlDto) {
    return this.documentsService.requestUploadUrl(caseId, dto);
  }

  @Get("cases/:caseId/documents")
  listDocuments(@Param("caseId", ParseUUIDPipe) caseId: string) {
    return this.documentsService.listDocuments(caseId);
  }

  @Post("cases/:caseId/documents")
  createDocument(@Param("caseId", ParseUUIDPipe) caseId: string, @Body() dto: CreateDocumentDto) {
    return this.documentsService.createDocument(caseId, dto);
  }

  @Get("documents/:id/download")
  getDownloadUrl(@Param("id", ParseUUIDPipe) id: string) {
    return this.documentsService.getDownloadUrl(id);
  }
}
