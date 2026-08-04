import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { FrameAgreementsService } from "./frame-agreements.service";
import { CreateFrameAgreementDto, CreateRevisionDto } from "./dto/frame-agreement.dto";

@Controller("frame-agreements")
export class FrameAgreementsController {
  constructor(private readonly frameAgreementsService: FrameAgreementsService) {}

  @Get()
  list(@Query("agreementNo") agreementNo?: string) {
    return this.frameAgreementsService.list(agreementNo);
  }

  @Post()
  create(@Body() dto: CreateFrameAgreementDto) {
    return this.frameAgreementsService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.frameAgreementsService.getById(id);
  }

  @Post(":id/revisions")
  createRevision(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateRevisionDto) {
    return this.frameAgreementsService.createRevision(id, dto);
  }
}
