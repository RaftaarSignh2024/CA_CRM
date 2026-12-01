import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CatalogService } from './catalog.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(AuthGuard('jwt'))
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Permissions('tasks.read')
  @Get('services')
  list(
    @Query('q') q?: string,
    @Query('department') department?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 50) || 50));
    return this.catalog.list({ q, department, page: p, pageSize: ps });
  }

  @Permissions('setup.admin')
  @Post('services')
  create(@Body() dto: CreateServiceDto) {
    return this.catalog.create(dto);
  }

  @Permissions('setup.admin')
  @Get('services/:id')
  getById(@Param('id') id: string) {
    return this.catalog.getById(id);
  }

  @Permissions('setup.admin')
  @Patch('services/:id')
  update(@Param('id') id: string, @Body() dto: UpdateServiceDto) {
    return this.catalog.update(id, dto);
  }

  @Permissions('setup.admin')
  @Delete('services/:id')
  delete(@Param('id') id: string, @CurrentUser() user?: { userId: string }) {
    return this.catalog.softDelete(id, user?.userId ?? 'system');
  }
}
