import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { BulkUpsertMatrixDto } from './dto/bulk-upsert-matrix.dto';
import { MatrixService } from './matrix.service';

@UseGuards(AuthGuard('jwt'))
@Controller('matrix')
export class MatrixController {
  constructor(private readonly matrix: MatrixService) {}

  @Permissions('tasks.read')
  @Get('grid')
  grid(
    @Query('groupId') groupId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(100, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.matrix.grid({ groupId, departmentId, q, page: p, pageSize: ps });
  }

  @Permissions('tasks.read')
  @Get()
  list(
    @Query('clientId') clientId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(500, Math.max(1, Number(pageSize ?? 100) || 100));
    return this.matrix.list({ clientId, page: p, pageSize: ps });
  }

  @Permissions('tasks.write')
  @Post('bulk')
  bulk(@Body() dto: BulkUpsertMatrixDto) {
    return this.matrix.bulkUpsert(dto);
  }
}
