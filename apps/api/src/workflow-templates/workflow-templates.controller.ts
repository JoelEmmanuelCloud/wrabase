import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from "@nestjs/common";
import { WorkflowTemplatesService } from "./workflow-templates.service";
import { CreateWorkflowTemplateDto } from "./dto/create-workflow-template.dto";
import { UpdateWorkflowTemplateDto } from "./dto/update-workflow-template.dto";
import { CloneWorkflowTemplateDto } from "./dto/clone-workflow-template.dto";
import { ListWorkflowTemplatesDto } from "./dto/list-workflow-templates.dto";

@Controller("workflow-templates")
export class WorkflowTemplatesController {
  constructor(private readonly workflowTemplatesService: WorkflowTemplatesService) {}

  @Get()
  list(@Query() query: ListWorkflowTemplatesDto) {
    return this.workflowTemplatesService.list(query);
  }

  @Post("auto-configure")
  autoConfigure() {
    return this.workflowTemplatesService.autoConfigure();
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.workflowTemplatesService.getById(id);
  }

  @Post()
  create(@Body() dto: CreateWorkflowTemplateDto) {
    return this.workflowTemplatesService.create(dto);
  }

  @Patch(":id")
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateWorkflowTemplateDto) {
    return this.workflowTemplatesService.update(id, dto);
  }

  @Post(":id/clone")
  clone(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CloneWorkflowTemplateDto) {
    return this.workflowTemplatesService.clone(id, dto);
  }
}
