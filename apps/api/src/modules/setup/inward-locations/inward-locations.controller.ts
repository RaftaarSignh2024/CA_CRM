import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CreateInwardLocationDto } from './dto/create-inward-location.dto';
import { UpdateInwardLocationDto } from './dto/update-inward-location.dto';
import { InwardLocationsService } from './inward-locations.service';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@UseGuards(AuthGuard('jwt'))
@Permissions('setup.admin')
@Controller('setup/inward-locations')
export class InwardLocationsController {
  constructor(private readonly inward: InwardLocationsService) {}

  @Get()
  list(@Query('q') q?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.inward.list({ q, page: p, pageSize: ps });
  }

  @Post()
  create(@Body() dto: CreateInwardLocationDto) {
    return this.inward.create(dto);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.inward.getById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateInwardLocationDto) {
    return this.inward.update(id, dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @CurrentUser() user?: { userId: string }) {
    return this.inward.softDelete(id, user?.userId ?? 'system');
  }
}
