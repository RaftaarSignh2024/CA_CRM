import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../../../core/audit/audit.service';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { TenancyContextService } from '../../../core/tenancy/tenancy-context.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { UpdateDepartmentDto } from './dto/update-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async list(input: { q?: string; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();

    const where: Record<string, unknown> = {
      tenantId,
      deletedAt: null,
    };

    if (input.q) where.name = { contains: input.q, mode: 'insensitive' };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.department.count({ where: where as never }),
      this.prisma.department.findMany({
        where: where as never,
        orderBy: { updatedAt: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: { manager: { select: { id: true, name: true, email: true } } },
      }),
    ]);

    return { total, items };
  }

  async create(dto: CreateDepartmentDto) {
    const tenantId = this.requireTenant();

    if (dto.managerId) {
      const manager = await this.prisma.user.findFirst({
        where: { id: dto.managerId, tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!manager) throw new BadRequestException('Invalid managerId');
    }

    const row = await this.prisma.department.create({
      data: {
        tenantId,
        name: dto.name.trim(),
        managerId: dto.managerId,
        isActive: dto.isActive ?? true,
      },
      include: { manager: { select: { id: true, name: true, email: true } } },
    });

    await this.audit.log({
      entityType: 'Department',
      entityId: row.id,
      action: 'CREATE',
      metadata: { name: row.name },
    });

    return row;
  }

  async getById(id: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.department.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { manager: { select: { id: true, name: true, email: true } } },
    });
    if (!row) throw new NotFoundException('Department not found');
    return row;
  }

  async update(id: string, dto: UpdateDepartmentDto) {
    const tenantId = this.requireTenant();
    const dept = await this.prisma.department.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!dept) throw new NotFoundException('Department not found');

    const nextName = dto.name?.trim();
    if (nextName) {
      const exists = await this.prisma.department.findFirst({
        where: { tenantId, deletedAt: null, name: nextName, id: { not: id } },
        select: { id: true },
      });
      if (exists) throw new BadRequestException('Department already exists');
    }

    if (dto.managerId) {
      const manager = await this.prisma.user.findFirst({
        where: { id: dto.managerId, tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!manager) throw new BadRequestException('Invalid managerId');
    }

    const row = await this.prisma.department.update({
      where: { id },
      data: {
        ...(nextName ? { name: nextName } : {}),
        ...(dto.managerId !== undefined ? { managerId: dto.managerId } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { manager: { select: { id: true, name: true, email: true } } },
    });

    await this.audit.log({
      entityType: 'Department',
      entityId: row.id,
      action: 'UPDATE',
      metadata: { name: row.name },
    });

    return row;
  }

  async softDelete(id: string, deletedBy: string) {
    const tenantId = this.requireTenant();
    const dept = await this.prisma.department.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!dept) throw new NotFoundException('Department not found');

    const suffix = `__deleted__${Date.now()}`;
    const nextName = `${dept.name}${suffix}`.slice(0, 200);
    await this.prisma.department.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy, name: nextName },
    });

    await this.audit.log({
      entityType: 'Department',
      entityId: id,
      action: 'DELETE',
      metadata: { name: dept.name },
    });

    return { ok: true };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
