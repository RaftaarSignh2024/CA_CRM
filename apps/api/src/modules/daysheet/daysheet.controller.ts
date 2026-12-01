import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { DaySheetEntryType } from '@prisma/client';
import { DaySheetService } from './daysheet.service';
import { CreateDaySheetEntryDto } from './dto/create-daysheet-entry.dto';

@UseGuards(AuthGuard('jwt'))
@Controller('daysheet')
export class DaySheetController {
  constructor(private readonly daysheet: DaySheetService) {}

  @Get('my')
  listMy(@Query('date') date?: string, @Query('type') type?: DaySheetEntryType) {
    return this.daysheet.listMy({ date, type });
  }

  @Post()
  create(@Body() dto: CreateDaySheetEntryDto) {
    return this.daysheet.create(dto);
  }
}

