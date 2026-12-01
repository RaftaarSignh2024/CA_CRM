import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RbacService } from './rbac.service';

@UseGuards(AuthGuard('jwt'))
@Controller('rbac')
export class RbacController {
  constructor(private readonly rbac: RbacService) {}

  @Permissions('setup.admin')
  @Get('permissions')
  permissions() {
    return this.rbac.permissions();
  }

  @Permissions('setup.admin')
  @Get('roles')
  roles() {
    return this.rbac.listRoles();
  }

  @Permissions('setup.admin')
  @Get('roles/:id')
  role(@Param('id') id: string) {
    return this.rbac.getRole(id);
  }

  @Permissions('setup.admin')
  @Post('roles')
  createRole(@Body() dto: CreateRoleDto) {
    return this.rbac.createRole(dto);
  }

  @Permissions('setup.admin')
  @Patch('roles/:id')
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.rbac.updateRole(id, dto);
  }

  @Permissions('setup.admin')
  @Delete('roles/:id')
  deleteRole(@Param('id') id: string) {
    return this.rbac.deleteRole(id);
  }
}

