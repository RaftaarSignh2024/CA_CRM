import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { LeadActivityType, LeadStage, Prisma } from '@prisma/client';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';

function dateOnly(input: Date) {
  const d = new Date(input);
  d.setHours(0, 0, 0, 0);
  return d;
}

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async list(input: {
    q?: string;
    stage?: LeadStage;
    ownerId?: string;
    assigned?: 'ASSIGNED' | 'UNASSIGNED' | 'ALL';
    from?: string;
    to?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();

    const where: Record<string, unknown> = {
      tenantId,
      deletedAt: null,
      ...(input.stage ? { stage: input.stage } : {}),
      ...(input.ownerId ? { ownerId: input.ownerId } : {}),
    };

    if (input.assigned === 'ASSIGNED') where.ownerId = { not: null };
    if (input.assigned === 'UNASSIGNED') where.ownerId = null;

    if (input.from || input.to) {
      const from = input.from ? dateOnly(new Date(input.from)) : undefined;
      const to = input.to ? dateOnly(new Date(input.to)) : undefined;
      where.createdAt = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lt: new Date((to ?? new Date()).getTime() + 24 * 60 * 60 * 1000) } : {}),
      };
    }

    if (input.q) {
      where.OR = [
        { name: { contains: input.q, mode: 'insensitive' } },
        { companyName: { contains: input.q, mode: 'insensitive' } },
        { email: { contains: input.q, mode: 'insensitive' } },
        { phone: { contains: input.q, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.lead.count({ where: where as never }),
      this.prisma.lead.findMany({
        where: where as never,
        orderBy: [{ nextFollowUpAt: 'asc' }, { updatedAt: 'desc' }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          owner: { select: { id: true, name: true, email: true } },
          // service: { select: { id: true, name: true } },
        },
      }),
    ]);

    const leadIds = items.map((l) => l.id);
    const activityGroups = leadIds.length
      ? await this.prisma.leadActivity.groupBy({
          by: ['leadId', 'type'],
          where: { tenantId, leadId: { in: leadIds } },
          _count: { _all: true },
        })
      : [];

    const byLead = new Map<string, { task: number; meeting: number; call: number }>();
    for (const g of activityGroups) {
      const curr = byLead.get(g.leadId) ?? { task: 0, meeting: 0, call: 0 };
      if (g.type === LeadActivityType.TASK) curr.task = g._count._all;
      if (g.type === LeadActivityType.MEETING) curr.meeting = g._count._all;
      if (g.type === LeadActivityType.CALL) curr.call = g._count._all;
      byLead.set(g.leadId, curr);
    }

    const enriched = items.map((l) => ({
      ...l,
      activityCounts: byLead.get(l.id) ?? { task: 0, meeting: 0, call: 0 },
    }));

    return { total, items: enriched };
  }

  async create(dto: CreateLeadDto) {
    const tenantId = this.requireTenant();

    if (dto.ownerId) {
      const owner = await this.prisma.user.findFirst({ where: { id: dto.ownerId, tenantId, deletedAt: null, status: 'ACTIVE' } });
      if (!owner) throw new BadRequestException('Invalid ownerId');
    }

    const row = await this.prisma.lead.create({
      data: {
        tenantId,
        ownerId: dto.ownerId,
        name: dto.name.trim(),
        companyName: dto.companyName,
        email: dto.email,
        phone: dto.phone,
        source: dto.source,
        stage: dto.stage ?? LeadStage.NEW_LEAD,
        value: dto.value ? new Prisma.Decimal(dto.value) : undefined,
        nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : undefined,
        // serviceId: dto.serviceId,
        notes: dto.notes,
      },
    });

    await this.audit.log({ entityType: 'Lead', entityId: row.id, action: 'CREATE', metadata: { stage: row.stage } });

    return row;
  }

  async addActivity(leadId: string, input: { type: LeadActivityType; note?: string }) {
    const tenantId = this.requireTenant();
    const lead = await this.prisma.lead.findFirst({ where: { id: leadId, tenantId, deletedAt: null }, select: { id: true } });
    if (!lead) throw new NotFoundException('Lead not found');

    const row = await this.prisma.leadActivity.create({
      data: {
        tenantId,
        leadId,
        type: input.type,
        note: input.note,
      },
    });

    await this.audit.log({ entityType: 'Lead', entityId: leadId, action: 'ACTIVITY', metadata: { type: row.type } });

    return row;
  }

  async bulkUpdate(input: { ids: string[]; stage?: LeadStage; ownerId?: string | null; nextFollowUpAt?: string | null }) {
    const tenantId = this.requireTenant();
    if (!input.ids.length) throw new BadRequestException('No ids');

    if (input.ownerId) {
      const owner = await this.prisma.user.findFirst({
        where: { id: input.ownerId, tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!owner) throw new BadRequestException('Invalid ownerId');
    }

    const res = await this.prisma.lead.updateMany({
      where: { tenantId, id: { in: input.ids }, deletedAt: null },
      data: {
        ...(input.stage !== undefined ? { stage: input.stage } : {}),
        ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
        ...(input.nextFollowUpAt !== undefined
          ? { nextFollowUpAt: input.nextFollowUpAt ? new Date(input.nextFollowUpAt) : null }
          : {}),
      },
    });

    await this.audit.log({ entityType: 'Lead', entityId: 'bulk', action: 'BULK_UPDATE', metadata: { count: res.count } });

    return { updated: res.count };
  }

  async update(id: string, dto: UpdateLeadDto) {
    const tenantId = this.requireTenant();
    const existing = await this.prisma.lead.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!existing) throw new NotFoundException('Lead not found');

    if (dto.ownerId) {
      const owner = await this.prisma.user.findFirst({ where: { id: dto.ownerId, tenantId, deletedAt: null, status: 'ACTIVE' } });
      if (!owner) throw new BadRequestException('Invalid ownerId');
    }

    const row = await this.prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...(dto.ownerId !== undefined ? { ownerId: dto.ownerId } : {}),
        ...(dto.name ? { name: dto.name.trim() } : {}),
        ...(dto.companyName !== undefined ? { companyName: dto.companyName } : {}),
        ...(dto.email !== undefined ? { email: dto.email } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.source !== undefined ? { source: dto.source } : {}),
        ...(dto.stage !== undefined ? { stage: dto.stage } : {}),
        ...(dto.value !== undefined ? { value: dto.value ? new Prisma.Decimal(dto.value) : null } : {}),
        ...(dto.nextFollowUpAt !== undefined ? { nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : null } : {}),
        ...(dto.serviceId !== undefined ? { serviceId: dto.serviceId } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      },
    });

    await this.audit.log({ entityType: 'Lead', entityId: row.id, action: 'UPDATE', metadata: { stage: row.stage } });

    return row;
  }

  async delete(id: string) {
    const tenantId = this.requireTenant();
    const existing = await this.prisma.lead.findFirst({ where: { id, tenantId, deletedAt: null } });
    if (!existing) throw new NotFoundException('Lead not found');

    await this.prisma.lead.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });

    await this.audit.log({ entityType: 'Lead', entityId: id, action: 'DELETE' });
    return { success: true };
  }

  async getLogs(id: string) {
    const tenantId = this.requireTenant();
    return this.prisma.auditEvent.findMany({
      where: { tenantId, entityType: 'Lead', entityId: id },
      orderBy: { createdAt: 'desc' },
      include: { actor: { select: { name: true } } },
    });
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
