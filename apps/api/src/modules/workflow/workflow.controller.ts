import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { SaveWorkflowSetupDto } from './dto/save-workflow-setup.dto';
import { WorkflowService } from './workflow.service';

@UseGuards(AuthGuard('jwt'))
@Controller('workflow')
export class WorkflowController {
  constructor(private readonly workflow: WorkflowService) {}

  @Permissions('workflow.read')
  @Get('departments')
  departments() {
    return this.workflow.listDepartments();
  }

  @Permissions('workflow.read')
  @Get('work-categories')
  workCategories(@Query('departmentId') departmentId?: string) {
    if (!departmentId) return { department: null, items: [] };
    return this.workflow.listWorkCategories({ departmentId });
  }

  @Permissions('workflow.read')
  @Get('setup')
  setup(@Query('departmentId') departmentId?: string) {
    if (!departmentId) return { department: null, items: [] };
    return this.workflow.getSetup({ departmentId });
  }

  @Permissions('workflow.write')
  @Patch('setup')
  saveSetup(@Body() dto: SaveWorkflowSetupDto) {
    return this.workflow.saveSetup(dto);
  }
}
