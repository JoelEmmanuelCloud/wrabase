import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from "@nestjs/common";
import { WorkInstructionsService } from "./work-instructions.service";
import {
  CreateWorkInstructionDto,
  CreateWorkInstructionLineDto,
  UpdateWorkInstructionDto,
  UpdateWorkInstructionLineDto,
} from "./dto/work-instruction.dto";

@Controller()
export class WorkInstructionsController {
  constructor(private readonly workInstructionsService: WorkInstructionsService) {}

  @Get("cases/:caseId/work-instructions")
  list(@Param("caseId", ParseUUIDPipe) caseId: string) {
    return this.workInstructionsService.list(caseId);
  }

  @Post("cases/:caseId/work-instructions")
  create(@Param("caseId", ParseUUIDPipe) caseId: string, @Body() dto: CreateWorkInstructionDto) {
    return this.workInstructionsService.create(caseId, dto);
  }

  @Get("work-instructions/:id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.workInstructionsService.getById(id);
  }

  @Patch("work-instructions/:id")
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateWorkInstructionDto) {
    return this.workInstructionsService.update(id, dto);
  }

  @Post("work-instructions/:id/lines")
  addLine(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateWorkInstructionLineDto) {
    return this.workInstructionsService.addLine(id, dto);
  }

  @Patch("work-instructions/:id/lines/:lineId")
  updateLine(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("lineId", ParseUUIDPipe) lineId: string,
    @Body() dto: UpdateWorkInstructionLineDto,
  ) {
    return this.workInstructionsService.updateLine(id, lineId, dto);
  }

  @Delete("work-instructions/:id/lines/:lineId")
  deleteLine(@Param("id", ParseUUIDPipe) id: string, @Param("lineId", ParseUUIDPipe) lineId: string) {
    return this.workInstructionsService.deleteLine(id, lineId);
  }
}
