import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { TaskboardService } from './taskboard.service';

@UseGuards(AuthGuard('jwt'))
@Controller('taskboard')
export class TaskboardController {
  constructor(private readonly taskboard: TaskboardService) {}

  @Permissions('tasks.read')
  @Get('periods')
  periods() {
    return this.taskboard.periods();
  }

  @Permissions('tasks.read')
  @Get('bird-eye/summary')
  birdEyeSummary(
    @Query('includePlannedInWip') includePlannedInWip?: string,
    @Query('periodLabel') periodLabel?: string,
    @Query('taskIdQ') taskIdQ?: string,
    @Query('customerQ') customerQ?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('dueMonth') dueMonth?: string,
  ) {
    return this.taskboard.birdEyeSummary({
      includePlannedInWip: includePlannedInWip === '1' || includePlannedInWip === 'true',
      periodLabel: periodLabel || undefined,
      taskIdQ: taskIdQ || undefined,
      customerQ: customerQ || undefined,
      status: status || undefined,
      priority: priority || undefined,
      dueMonth: dueMonth || undefined,
    });
  }

  @Permissions('tasks.read')
  @Get('bird-eye/tasks')
  birdEyeTasks(
    @Query('serviceId') serviceId?: string,
    @Query('includePlannedInWip') includePlannedInWip?: string,
    @Query('excludeClosed') excludeClosed?: string,
    @Query('periodLabel') periodLabel?: string,
    @Query('taskIdQ') taskIdQ?: string,
    @Query('customerQ') customerQ?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('dueMonth') dueMonth?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.taskboard.birdEyeTasks({
      serviceId: serviceId || undefined,
      includePlannedInWip: includePlannedInWip === '1' || includePlannedInWip === 'true',
      excludeClosed: excludeClosed === '1' || excludeClosed === 'true',
      periodLabel: periodLabel || undefined,
      taskIdQ: taskIdQ || undefined,
      customerQ: customerQ || undefined,
      status: status || undefined,
      priority: priority || undefined,
      dueMonth: dueMonth || undefined,
      page: p,
      pageSize: ps,
    });
  }

  @Permissions('tasks.read')
  @Get('bird-eye/export')
  birdEyeExport(
    @Query('serviceId') serviceId?: string,
    @Query('includePlannedInWip') includePlannedInWip?: string,
    @Query('excludeClosed') excludeClosed?: string,
    @Query('periodLabel') periodLabel?: string,
    @Query('taskIdQ') taskIdQ?: string,
    @Query('customerQ') customerQ?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('dueMonth') dueMonth?: string,
  ) {
    return this.taskboard.birdEyeExport({
      serviceId: serviceId || undefined,
      includePlannedInWip: includePlannedInWip === '1' || includePlannedInWip === 'true',
      excludeClosed: excludeClosed === '1' || excludeClosed === 'true',
      periodLabel: periodLabel || undefined,
      taskIdQ: taskIdQ || undefined,
      customerQ: customerQ || undefined,
      status: status || undefined,
      priority: priority || undefined,
      dueMonth: dueMonth || undefined,
    });
  }

  @Permissions('tasks.read')
  @Get('list-view')
  listView(
    @Query('includePlannedInWip') includePlannedInWip?: string,
    @Query('excludeClosed') excludeClosed?: string,
    @Query('duePreset') duePreset?: 'THIS_WEEK' | 'OVERDUE' | 'DUE_TODAY' | 'DUE_TOMORROW' | 'ALL',
    @Query('periodLabel') periodLabel?: string,
    @Query('serviceId') serviceId?: string,
    @Query('taskIdQ') taskIdQ?: string,
    @Query('customerQ') customerQ?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('dueMonth') dueMonth?: string,
    @Query('sortBy') sortBy?: 'DUE_DATE' | 'PRIORITY' | 'UPDATED',
    @Query('sortDir') sortDir?: 'ASC' | 'DESC',
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.taskboard.listView({
      includePlannedInWip: includePlannedInWip === '1' || includePlannedInWip === 'true',
      excludeClosed: excludeClosed === '1' || excludeClosed === 'true',
      duePreset: duePreset ?? 'ALL',
      periodLabel: periodLabel || undefined,
      serviceId: serviceId || undefined,
      taskIdQ: taskIdQ || undefined,
      customerQ: customerQ || undefined,
      status: status || undefined,
      priority: priority || undefined,
      dueMonth: dueMonth || undefined,
      sortBy: sortBy ?? 'DUE_DATE',
      sortDir: sortDir ?? 'DESC',
      page: p,
      pageSize: ps,
    });
  }

  @Permissions('tasks.read')
  @Get('list-view/export')
  listViewExport(
    @Query('includePlannedInWip') includePlannedInWip?: string,
    @Query('excludeClosed') excludeClosed?: string,
    @Query('duePreset') duePreset?: 'THIS_WEEK' | 'OVERDUE' | 'DUE_TODAY' | 'DUE_TOMORROW' | 'ALL',
    @Query('periodLabel') periodLabel?: string,
    @Query('serviceId') serviceId?: string,
    @Query('taskIdQ') taskIdQ?: string,
    @Query('customerQ') customerQ?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('dueMonth') dueMonth?: string,
    @Query('sortBy') sortBy?: 'DUE_DATE' | 'PRIORITY' | 'UPDATED',
    @Query('sortDir') sortDir?: 'ASC' | 'DESC',
  ) {
    return this.taskboard.listViewExport({
      includePlannedInWip: includePlannedInWip === '1' || includePlannedInWip === 'true',
      excludeClosed: excludeClosed === '1' || excludeClosed === 'true',
      duePreset: duePreset ?? 'ALL',
      periodLabel: periodLabel || undefined,
      serviceId: serviceId || undefined,
      taskIdQ: taskIdQ || undefined,
      customerQ: customerQ || undefined,
      status: status || undefined,
      priority: priority || undefined,
      dueMonth: dueMonth || undefined,
      sortBy: sortBy ?? 'DUE_DATE',
      sortDir: sortDir ?? 'DESC',
    });
  }
}
