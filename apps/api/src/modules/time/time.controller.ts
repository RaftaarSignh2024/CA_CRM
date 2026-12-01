import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CreateTimeLogDto } from './dto/create-time-log.dto';
import { TimeService } from './time.service';

@UseGuards(AuthGuard('jwt'))
@Controller('time')
export class TimeController {
  constructor(private readonly time: TimeService) {}

  @Permissions('tasks.read')
  @Get('my')
  listMy(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.time.listMy({ from, to, page: p, pageSize: ps });
  }

  @Permissions('tasks.write')
  @Post('logs')
  create(@Body() dto: CreateTimeLogDto) {
    return this.time.create(dto);
  }
}
