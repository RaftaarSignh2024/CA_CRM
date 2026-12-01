import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async list(input: { q?: string; department?: string; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();
    const where = {
      tenantId,
      deletedAt: null,
      ...(input.department ? { department: input.department } : {}),
      ...(input.q
        ? {
            OR: [
              { code: { contains: input.q, mode: 'insensitive' as const } },
              { name: { contains: input.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.serviceCatalogItem.count({ where }),
      this.prisma.serviceCatalogItem.findMany({
        where,
        orderBy: { code: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
    ]);

    return { total, items };
  }

  async create(dto: CreateServiceDto) {
    const tenantId = this.requireTenant();
    const code = dto.code.trim().toUpperCase();

    const exists = await this.prisma.serviceCatalogItem.findFirst({
      where: { tenantId, code, deletedAt: null },
    });
    if (exists) throw new BadRequestException('Service code already exists');

    const row = await this.prisma.serviceCatalogItem.create({
      data: {
        tenantId,
        code,
        name: dto.name.trim(),
        department: dto.department,
        periodicity: dto.periodicity,
        fees: dto.fees,
        instancesPerYear: dto.instancesPerYear,
        isActive: dto.isActive ?? true,
      },
    });

    await this.audit.log({
      entityType: 'ServiceCatalogItem',
      entityId: row.id,
      action: 'CREATE',
      metadata: { code: row.code },
    });
    return row;
  }

  async getById(id: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.serviceCatalogItem.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!row) throw new NotFoundException('Work category not found');
    return row;
  }

  async update(id: string, dto: UpdateServiceDto) {
    const tenantId = this.requireTenant();
    const existing = await this.prisma.serviceCatalogItem.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, code: true },
    });
    if (!existing) throw new NotFoundException('Work category not found');

    const data: Record<string, unknown> = {};
    if (dto.code !== undefined) {
      const code = dto.code.trim().toUpperCase();
      if (!code) throw new BadRequestException('Code is required');
      const dup = await this.prisma.serviceCatalogItem.findFirst({
        where: { tenantId, deletedAt: null, code, id: { not: id } },
        select: { id: true },
      });
      if (dup) throw new BadRequestException('Service code already exists');
      data.code = code;
    }
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.department !== undefined) data.department = dto.department || null;
    if (dto.periodicity !== undefined) data.periodicity = dto.periodicity || null;
    if (dto.fees !== undefined) data.fees = dto.fees;
    if (dto.instancesPerYear !== undefined) data.instancesPerYear = dto.instancesPerYear;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    const row = await this.prisma.serviceCatalogItem.update({
      where: { id },
      data: data as any,
    });

    await this.audit.log({
      entityType: 'ServiceCatalogItem',
      entityId: row.id,
      action: 'UPDATE',
      metadata: { fromCode: existing.code, toCode: row.code },
    });
    return row;
  }

  async softDelete(id: string, actorId: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.serviceCatalogItem.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, code: true },
    });
    if (!row) throw new NotFoundException('Work category not found');

    const suffix = `__deleted__${Date.now()}`;
    const nextCode = `${row.code}${suffix}`.slice(0, 200);
    const updated = await this.prisma.serviceCatalogItem.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: actorId, code: nextCode },
    });

    await this.audit.log({
      entityType: 'ServiceCatalogItem',
      entityId: updated.id,
      action: 'DELETE',
      metadata: { code: row.code },
    });
    return { ok: true };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
