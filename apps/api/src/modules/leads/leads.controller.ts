import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { LeadStage } from '@prisma/client';
import { AddLeadActivityDto } from './dto/add-lead-activity.dto';
import { BulkUpdateLeadsDto } from './dto/bulk-update-leads.dto';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { LeadsService } from './leads.service';

@UseGuards(AuthGuard('jwt'))
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('stage') stage?: LeadStage,
    @Query('ownerId') ownerId?: string,
    @Query('assigned') assigned?: 'ASSIGNED' | 'UNASSIGNED' | 'ALL',
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.leads.list({ q, stage, ownerId, assigned, from, to, page: p, pageSize: ps });
  }

  @Post()
  create(@Body() dto: CreateLeadDto) {
    return this.leads.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateLeadDto) {
    return this.leads.update(id, dto);
  }

  @Post(':id/activities')
  addActivity(@Param('id') id: string, @Body() dto: AddLeadActivityDto) {
    return this.leads.addActivity(id, dto);
  }

  @Post('bulk')
  bulkUpdate(@Body() dto: BulkUpdateLeadsDto) {
    return this.leads.bulkUpdate(dto);
  }

  @Post(':id/delete')
  delete(@Param('id') id: string) {
    return this.leads.delete(id);
  }

  @Get(':id/logs')
  getLogs(@Param('id') id: string) {
    return this.leads.getLogs(id);
  }
}
