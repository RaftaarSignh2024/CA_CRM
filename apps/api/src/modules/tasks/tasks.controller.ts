import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TaskStatus } from '@prisma/client';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { BulkUpdateTasksDto } from './dto/bulk-update-tasks.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TransitionTaskDto } from './dto/transition-task.dto';
import { TasksService } from './tasks.service';

@UseGuards(AuthGuard('jwt'))
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Permissions('tasks.read')
  @Get()
  list(
    @Query('q') q?: string,
    @Query('status') status?: TaskStatus,
    @Query('assigneeId') assigneeId?: string,
    @Query('clientId') clientId?: string,
    @Query('dueFrom') dueFrom?: string,
    @Query('dueTo') dueTo?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.tasks.list({
      q,
      status,
      assigneeId,
      clientId,
      dueFrom,
      dueTo,
      page: p,
      pageSize: ps,
    });
  }

  @Permissions('tasks.read')
  @Get(':id')
  get(@Param('id') id: string) {
    return this.tasks.getById(id);
  }

  @Permissions('tasks.write')
  @Post()
  create(@Body() dto: CreateTaskDto) {
    return this.tasks.create(dto);
  }

  @Permissions('tasks.write')
  @Post(':id/transition')
  transition(@Param('id') id: string, @Body() dto: TransitionTaskDto) {
    return this.tasks.transition(id, dto.status);
  }

  @Permissions('tasks.write')
  @Post('bulk')
  bulk(@Body() dto: BulkUpdateTasksDto) {
    return this.tasks.bulkUpdate(dto);
  }
}
