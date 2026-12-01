import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { ImportUsersDto } from './dto/import-users.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateMyPreferencesDto } from './dto/update-my-preferences.dto';
import { UpdateUserRolesDto } from './dto/update-user-roles.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@UseGuards(AuthGuard('jwt'))
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Permissions('setup.admin')
  @Get('employee-code/next')
  nextEmployeeCode() {
    return this.users.nextEmployeeCode().then((code) => ({ code }));
  }

  @Permissions('tasks.read')
  @Get('pick')
  pick(@Query('q') q?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 50) || 50));
    return this.users.pick({ q, page: p, pageSize: ps });
  }

  @Get('me/preferences')
  myPreferences(@CurrentUser() user?: { userId: string }) {
    if (!user?.userId) return { defaultLandingPath: null };
    return this.users.getMyPreferences({ userId: user.userId });
  }

  @Patch('me/preferences')
  updateMyPreferences(
    @CurrentUser() user?: { userId: string },
    @Body() dto?: UpdateMyPreferencesDto,
  ) {
    if (!user?.userId) return { defaultLandingPath: null };
    return this.users.updateMyPreferences({ userId: user.userId }, dto ?? {});
  }

  @Permissions('setup.admin')
  @Get('summary')
  summary() {
    return this.users.summary();
  }

  @Permissions('setup.admin')
  @Get('org')
  org() {
    return this.users.orgStructure();
  }

  @Permissions('setup.admin')
  @Get(':id')
  getById(@Param('id') id: string) {
    return this.users.getById(id);
  }

  @Permissions('setup.admin')
  @Get()
  list(
    @Query('q') q?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.users.list({ q, status, page: p, pageSize: ps });
  }

  @Permissions('setup.admin')
  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }

  @Permissions('setup.admin')
  @Post(':id/photo')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
      storage: diskStorage({
        destination: (req, file, cb) => {
          const id = String((req as any).params?.id ?? 'unknown');
          const dest = join(process.cwd(), 'uploads', 'users', id);
          mkdirSync(dest, { recursive: true });
          cb(null, dest);
        },
        filename: (req, file, cb) => {
          const ext = extname(file.originalname || '') || '.bin';
          cb(null, `photo-${randomUUID()}${ext}`);
        },
      }),
    }),
  )
  async uploadPhoto(@Param('id') id: string, @UploadedFile() file?: any) {
    if (!file) return { ok: false };
    const rel = join('uploads', 'users', id, file.filename);
    await this.users.update(id, { photoPath: rel } as any);
    return { ok: true, path: rel };
  }

  @Permissions('setup.admin')
  @Post(':id/address-proof')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
      storage: diskStorage({
        destination: (req, file, cb) => {
          const id = String((req as any).params?.id ?? 'unknown');
          const dest = join(process.cwd(), 'uploads', 'users', id);
          mkdirSync(dest, { recursive: true });
          cb(null, dest);
        },
        filename: (req, file, cb) => {
          const ext = extname(file.originalname || '') || '.bin';
          cb(null, `address-proof-${randomUUID()}${ext}`);
        },
      }),
    }),
  )
  async uploadAddressProof(@Param('id') id: string, @UploadedFile() file?: any) {
    if (!file) return { ok: false };
    const rel = join('uploads', 'users', id, file.filename);
    await this.users.update(id, { addressProofPath: rel } as any);
    return { ok: true, path: rel };
  }

  @Permissions('setup.admin')
  @Post('import')
  importUsers(@Body() dto: ImportUsersDto) {
    return this.users.importUsers(dto);
  }

  @Permissions('setup.admin')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.users.update(id, dto);
  }

  @Permissions('setup.admin')
  @Patch(':id/roles')
  updateRoles(@Param('id') id: string, @Body() dto: UpdateUserRolesDto) {
    return this.users.updateRoles(id, dto.roleIds ?? []);
  }

  @Permissions('setup.admin')
  @Delete(':id')
  deleteUser(@Param('id') id: string, @CurrentUser() user?: { userId: string }) {
    return this.users.softDelete(id, user?.userId ?? 'system');
  }

  @Permissions('setup.admin')
  @Post(':id/reset-password')
  resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordDto) {
    return this.users.resetPassword(id, dto);
  }
}
