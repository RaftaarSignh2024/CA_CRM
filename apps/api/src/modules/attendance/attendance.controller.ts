import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { AttendanceService } from './attendance.service';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { LeaveDecisionDto } from './dto/leave-decision.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Post('check-in')
  checkIn(@Body() dto: CheckInDto) {
    return this.attendance.checkIn(dto);
  }

  @Post('check-out')
  checkOut(@Body() dto: CheckOutDto) {
    return this.attendance.checkOut(dto);
  }

  @Get('my')
  my(@Query('date') date?: string) {
    return this.attendance.myDay(date);
  }

  @Permissions('setup.admin')
  @Get('admin')
  adminList(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('userId') userId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 50) || 50));
    return this.attendance.adminList({ from, to, userId, page: p, pageSize: ps });
  }

  @Post('leave')
  requestLeave(@Body() dto: CreateLeaveRequestDto) {
    return this.attendance.requestLeave(dto);
  }

  @Permissions('setup.admin')
  @Post('leave/:id/decide')
  decideLeave(@Param('id') id: string, @Body() dto: LeaveDecisionDto) {
    return this.attendance.decideLeave(id, dto);
  }

  @Get('leaves')
  getLeaves() {
    return this.attendance.listLeaves();
  }
}

