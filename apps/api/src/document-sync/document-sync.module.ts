import { Module } from "@nestjs/common";
import { DocumentSyncController } from "./document-sync.controller";
import { DocumentSyncService } from "./document-sync.service";

@Module({
  controllers: [DocumentSyncController],
  providers: [DocumentSyncService],
})
export class DocumentSyncModule {}
