import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../../common/decorators/permissions.decorator';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';
import { DepartmentsService } from './departments.service';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';

@UseGuards(AuthGuard('jwt'))
@Permissions('setup.admin')
@Controller('setup/departments')
export class DepartmentsController {
  constructor(private readonly departments: DepartmentsService) {}

  @Get()
  list(@Query('q') q?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.departments.list({ q, page: p, pageSize: ps });
  }

  @Post()
  create(@Body() dto: CreateDepartmentDto) {
    return this.departments.create(dto);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.departments.getById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDepartmentDto) {
    return this.departments.update(id, dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @CurrentUser() user?: { userId: string }) {
    return this.departments.softDelete(id, user?.userId ?? 'system');
  }
}
