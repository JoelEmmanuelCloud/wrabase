import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { CasesService } from "./cases.service";
import { CreateCaseDto, CreateChildCaseDto } from "./dto/create-case.dto";
import {
  AddFollowerDto,
  ApproveCaseDto,
  BranchCaseDto,
  CreateAttachmentDto,
  ForwardCaseDto,
  ReferenceInfoDto,
  ReturnCaseDto,
  UnfreezeRequestDto,
} from "./dto/case-actions.dto";
import { ListCasesDto } from "./dto/list-cases.dto";

@Controller("cases")
export class CasesController {
  constructor(private readonly casesService: CasesService) {}

  @Get()
  list(@Query() query: ListCasesDto) {
    return this.casesService.list(query);
  }

  @Post()
  create(@Body() dto: CreateCaseDto) {
    return this.casesService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.casesService.getById(id);
  }

  @Post(":id/approve")
  approve(@Param("id", ParseUUIDPipe) id: string, @Body() dto: ApproveCaseDto) {
    return this.casesService.approve(id, dto);
  }

  @Post(":id/branch")
  branch(@Param("id", ParseUUIDPipe) id: string, @Body() dto: BranchCaseDto) {
    return this.casesService.branch(id, dto);
  }

  @Post(":id/return")
  returnToStage(@Param("id", ParseUUIDPipe) id: string, @Body() dto: ReturnCaseDto) {
    return this.casesService.return_(id, dto);
  }

  @Post(":id/forward")
  forward(@Param("id", ParseUUIDPipe) id: string, @Body() dto: ForwardCaseDto) {
    return this.casesService.forward(id, dto);
  }

  @Post(":id/followers")
  addFollower(@Param("id", ParseUUIDPipe) id: string, @Body() dto: AddFollowerDto) {
    return this.casesService.addFollower(id, dto);
  }

  @Post(":id/children")
  createChild(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateChildCaseDto) {
    return this.casesService.createChild(id, dto);
  }

  @Post(":id/unfreeze-request")
  unfreezeRequest(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UnfreezeRequestDto) {
    return this.casesService.unfreezeRequest(id, dto);
  }

  @Post(":id/unfreeze-approve")
  unfreezeApprove(@Param("id", ParseUUIDPipe) id: string) {
    return this.casesService.unfreezeApprove(id);
  }

  @Post(":id/requester-sign")
  requesterSign(@Param("id", ParseUUIDPipe) id: string) {
    return this.casesService.requesterSign(id);
  }

  @Patch(":id/reference-info")
  referenceInfo(@Param("id", ParseUUIDPipe) id: string, @Body() dto: ReferenceInfoDto) {
    return this.casesService.referenceInfo(id, dto);
  }

  @Post(":id/attachments")
  addAttachment(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateAttachmentDto) {
    return this.casesService.addAttachment(id, dto);
  }
}
