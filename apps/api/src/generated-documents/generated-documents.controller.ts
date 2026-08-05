import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { GeneratedDocumentsService } from "./generated-documents.service";
import { GenerateDocumentDto } from "./dto/generate-document.dto";

@Controller("cases/:caseId/generated-documents")
export class GeneratedDocumentsController {
  constructor(private readonly generatedDocumentsService: GeneratedDocumentsService) {}

  @Get()
  list(@Param("caseId", ParseUUIDPipe) caseId: string) {
    return this.generatedDocumentsService.list(caseId);
  }

  @Post()
  requestGeneration(@Param("caseId", ParseUUIDPipe) caseId: string, @Body() dto: GenerateDocumentDto) {
    return this.generatedDocumentsService.requestGeneration(caseId, dto);
  }
}
