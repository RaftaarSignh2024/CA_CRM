import { BadRequestException, Injectable } from '@nestjs/common';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { BulkUpsertMatrixDto } from './dto/bulk-upsert-matrix.dto';

@Injectable()
export class MatrixService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async list(input: { clientId?: string; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();

    const where = {
      tenantId,
      deletedAt: null,
      ...(input.clientId ? { clientId: input.clientId } : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.workMatrixEntry.count({ where }),
      this.prisma.workMatrixEntry.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          client: { select: { id: true, legalName: true } },
          service: {
            select: { id: true, code: true, name: true, periodicity: true },
          },
          owner: { select: { id: true, name: true } },
        },
      }),
    ]);

    return { total, items };
  }

  async grid(input: {
    groupId?: string;
    departmentId?: string;
    q?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();
    const q = (input.q ?? '').trim();

    const [services, totalClients, clients] = await this.prisma.$transaction([
      this.prisma.serviceCatalogItem.findMany({
        where: { tenantId, deletedAt: null },
        orderBy: [{ code: 'asc' }, { name: 'asc' }],
        select: { id: true, code: true, name: true, periodicity: true },
      }),
      this.prisma.client.count({
        where: {
          tenantId,
          deletedAt: null,
          ...(input.groupId ? { groupId: input.groupId } : {}),
          ...(input.departmentId ? { departmentId: input.departmentId } : {}),
          ...(q
            ? {
                OR: [
                  { legalName: { contains: q, mode: 'insensitive' as const } },
                  { tradeName: { contains: q, mode: 'insensitive' as const } },
                  { customerCode: { contains: q, mode: 'insensitive' as const } },
                ],
              }
            : {}),
        },
      }),
      this.prisma.client.findMany({
        where: {
          tenantId,
          deletedAt: null,
          ...(input.groupId ? { groupId: input.groupId } : {}),
          ...(input.departmentId ? { departmentId: input.departmentId } : {}),
          ...(q
            ? {
                OR: [
                  { legalName: { contains: q, mode: 'insensitive' as const } },
                  { tradeName: { contains: q, mode: 'insensitive' as const } },
                  { customerCode: { contains: q, mode: 'insensitive' as const } },
                ],
              }
            : {}),
        },
        orderBy: { legalName: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          legalName: true,
          customerCode: true,
          contacts: {
            where: { deletedAt: null },
            orderBy: { createdAt: 'asc' },
            take: 1,
            select: { name: true },
          },
        },
      }),
    ]);

    const clientIds = clients.map((c) => c.id);
    const entries = clientIds.length
      ? await this.prisma.workMatrixEntry.findMany({
          where: { tenantId, deletedAt: null, clientId: { in: clientIds } },
          select: { clientId: true, serviceId: true, isActive: true, dueRule: true },
        })
      : [];

    const totalPages = Math.max(1, Math.ceil(totalClients / input.pageSize));

    return {
      page: input.page,
      pageSize: input.pageSize,
      totalClients,
      totalPages,
      services,
      clients: clients.map((c) => ({
        id: c.id,
        customerCode: c.customerCode,
        legalName: c.legalName,
        contactPerson: c.contacts?.[0]?.name ?? null,
      })),
      entries,
    };
  }

  async bulkUpsert(dto: BulkUpsertMatrixDto) {
    const tenantId = this.requireTenant();
    if (!dto.entries || dto.entries.length === 0)
      throw new BadRequestException('entries is required');

    const clientIds = Array.from(new Set(dto.entries.map((e) => e.clientId)));
    const serviceIds = Array.from(new Set(dto.entries.map((e) => e.serviceId)));
    const ownerIds = Array.from(
      new Set(dto.entries.map((e) => e.ownerId).filter(Boolean) as string[]),
    );

    const [clients, services, owners] = await Promise.all([
      this.prisma.client.findMany({
        where: { id: { in: clientIds }, tenantId, deletedAt: null },
        select: { id: true },
      }),
      this.prisma.serviceCatalogItem.findMany({
        where: { id: { in: serviceIds }, tenantId, deletedAt: null },
        select: { id: true },
      }),
      ownerIds.length
        ? this.prisma.user.findMany({
            where: {
              id: { in: ownerIds },
              tenantId,
              deletedAt: null,
              status: 'ACTIVE',
            },
            select: { id: true },
          })
        : Promise.resolve([]),
    ]);

    if (clients.length !== clientIds.length)
      throw new BadRequestException('One or more clientId is invalid');
    if (services.length !== serviceIds.length)
      throw new BadRequestException('One or more serviceId is invalid');
    if (owners.length !== ownerIds.length)
      throw new BadRequestException('One or more ownerId is invalid');

    const rows = await this.prisma.$transaction(async (tx) => {
      const result = [];
      for (const entry of dto.entries) {
        const row = await tx.workMatrixEntry.upsert({
          where: {
            tenantId_clientId_serviceId: {
              tenantId,
              clientId: entry.clientId,
              serviceId: entry.serviceId,
            },
          },
          update: {
            isActive: entry.isActive ?? true,
            ownerId: entry.ownerId,
            dueRule: entry.dueRule,
          },
          create: {
            tenantId,
            clientId: entry.clientId,
            serviceId: entry.serviceId,
            isActive: entry.isActive ?? true,
            ownerId: entry.ownerId,
            dueRule: entry.dueRule,
          },
        });
        result.push(row);
      }
      return result;
    });

    await this.audit.log({
      entityType: 'WorkMatrixEntry',
      entityId: tenantId,
      action: 'BULK_UPSERT',
      metadata: { count: rows.length },
    });

    return { count: rows.length };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
