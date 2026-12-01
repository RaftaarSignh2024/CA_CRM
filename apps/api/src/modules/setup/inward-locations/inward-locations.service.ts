import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../../../core/audit/audit.service';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { TenancyContextService } from '../../../core/tenancy/tenancy-context.service';
import { CreateInwardLocationDto } from './dto/create-inward-location.dto';
import { UpdateInwardLocationDto } from './dto/update-inward-location.dto';

@Injectable()
export class InwardLocationsService {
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
      this.prisma.inwardLocation.count({ where: where as never }),
      this.prisma.inwardLocation.findMany({
        where: where as never,
        orderBy: { updatedAt: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
    ]);

    return { total, items };
  }

  async create(dto: CreateInwardLocationDto) {
    const tenantId = this.requireTenant();

    const name = dto.name.trim();
    const exists = await this.prisma.inwardLocation.findFirst({
      where: { tenantId, deletedAt: null, name },
      select: { id: true },
    });
    if (exists) throw new BadRequestException('Location already exists');

    const row = await this.prisma.inwardLocation.create({
      data: {
        tenantId,
        name,
        isActive: dto.isActive ?? true,
      },
    });

    await this.audit.log({
      entityType: 'InwardLocation',
      entityId: row.id,
      action: 'CREATE',
      metadata: { name: row.name },
    });

    return row;
  }

  async getById(id: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.inwardLocation.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!row) throw new NotFoundException('Location not found');
    return row;
  }

  async update(id: string, dto: UpdateInwardLocationDto) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.inwardLocation.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!row) throw new NotFoundException('Location not found');

    const nextName = dto.name?.trim();
    if (nextName) {
      const exists = await this.prisma.inwardLocation.findFirst({
        where: { tenantId, deletedAt: null, name: nextName, id: { not: id } },
        select: { id: true },
      });
      if (exists) throw new BadRequestException('Location already exists');
    }

    const updated = await this.prisma.inwardLocation.update({
      where: { id },
      data: {
        ...(nextName ? { name: nextName } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.audit.log({
      entityType: 'InwardLocation',
      entityId: id,
      action: 'UPDATE',
      metadata: { name: updated.name },
    });

    return updated;
  }

  async softDelete(id: string, deletedBy: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.inwardLocation.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!row) throw new NotFoundException('Location not found');

    const suffix = `__deleted__${Date.now()}`;
    const nextName = `${row.name}${suffix}`.slice(0, 200);
    await this.prisma.inwardLocation.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy, name: nextName },
    });

    await this.audit.log({
      entityType: 'InwardLocation',
      entityId: id,
      action: 'DELETE',
      metadata: { name: row.name },
    });

    return { ok: true };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
