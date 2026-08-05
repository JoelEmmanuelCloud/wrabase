import { Module } from "@nestjs/common";
import { RealtimeModule } from "../realtime/realtime.module";
import { GeneratedDocumentsController } from "./generated-documents.controller";
import { GeneratedDocumentsService } from "./generated-documents.service";
import { DocumentGenerationEventsService } from "./document-generation-events.service";

@Module({
  imports: [RealtimeModule],
  controllers: [GeneratedDocumentsController],
  providers: [GeneratedDocumentsService, DocumentGenerationEventsService],
})
export class GeneratedDocumentsModule {}
