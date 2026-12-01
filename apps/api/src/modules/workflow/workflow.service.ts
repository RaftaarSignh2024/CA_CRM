import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { SaveWorkflowSetupDto } from './dto/save-workflow-setup.dto';

function initials(name: string) {
  const parts = name
    .split(' ')
    .map((p) => p.trim())
    .filter(Boolean);
  const a = parts[0]?.[0] ?? '';
  const b = parts[1]?.[0] ?? '';
  return `${a}${b}`.toUpperCase() || '—';
}

function formatHrsFromMin(min: number) {
  const hrs = Math.floor(min / 60);
  const m = Math.floor(min % 60);
  return `${hrs}:${String(m).padStart(2, '0')}`;
}

@Injectable()
export class WorkflowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  async listDepartments() {
    const tenantId = this.requireTenant();
    return this.prisma.department.findMany({
      where: { tenantId, deletedAt: null, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    });
  }

  async listWorkCategories(input: { departmentId: string }) {
    const tenantId = this.requireTenant();

    const dept = await this.prisma.department.findFirst({
      where: { id: input.departmentId, tenantId, deletedAt: null, isActive: true },
      select: { id: true, name: true },
    });
    if (!dept) throw new BadRequestException('Invalid departmentId');

    const services = await this.prisma.serviceCatalogItem.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(dept.name
          ? { department: { contains: dept.name, mode: 'insensitive' as const } }
          : {}),
      },
      orderBy: { name: 'asc' },
      select: { id: true, code: true, name: true },
    });

    const serviceIds = services.map((s) => s.id);

    const matrixGroups = serviceIds.length
      ? await this.prisma.workMatrixEntry.groupBy({
          by: ['serviceId'],
          where: { tenantId, deletedAt: null, isActive: true, serviceId: { in: serviceIds } },
          _count: { _all: true },
        })
      : [];

    const assignedByService = new Map<string, number>();
    for (const g of matrixGroups) assignedByService.set(g.serviceId, g._count._all);

    const dueRuleGroups = serviceIds.length
      ? await this.prisma.workMatrixEntry.findMany({
          where: { tenantId, deletedAt: null, isActive: true, serviceId: { in: serviceIds } },
          select: { serviceId: true, dueRule: true, owner: { select: { id: true, name: true } } },
        })
      : [];

    const dueRuleStats = new Map<string, { total: number; withDue: number; freq: Map<string, number>; owners: Map<string, string> }>();
    for (const r of dueRuleGroups) {
      const st =
        dueRuleStats.get(r.serviceId) ??
        { total: 0, withDue: 0, freq: new Map<string, number>(), owners: new Map<string, string>() };
      st.total += 1;
      if (r.dueRule) {
        st.withDue += 1;
        st.freq.set(r.dueRule, (st.freq.get(r.dueRule) ?? 0) + 1);
      }
      if (r.owner?.id) st.owners.set(r.owner.id, r.owner.name);
      dueRuleStats.set(r.serviceId, st);
    }

    const taskAvgGroups = serviceIds.length
      ? await this.prisma.task.groupBy({
          by: ['serviceId'],
          where: { tenantId, deletedAt: null, serviceId: { in: serviceIds }, estimatedMin: { not: null } },
          _avg: { estimatedMin: true },
        })
      : [];

    const avgMinByService = new Map<string, number>();
    for (const g of taskAvgGroups) {
      if (g.serviceId && g._avg.estimatedMin) avgMinByService.set(g.serviceId, Math.round(g._avg.estimatedMin));
    }

    const items = services.map((s) => {
      const st = dueRuleStats.get(s.id);
      let dueRule: string | null = null;
      if (st?.freq.size) {
        let best: { v: string; n: number } | null = null;
        for (const [v, n] of st.freq.entries()) {
          if (!best || n > best.n) best = { v, n };
        }
        dueRule = best?.v ?? null;
      }

      const checklistPct = st?.total ? Math.round((st.withDue / Math.max(1, st.total)) * 100) : 0;

      const owners = Array.from(st?.owners.values() ?? []);
      const owner = owners.length === 1 ? initials(owners[0]) : owners.length > 1 ? '—' : '—';

      const avgMin = avgMinByService.get(s.id);
      const hrs = avgMin ? formatHrsFromMin(avgMin) : '—';

      return {
        id: s.id,
        name: s.name,
        dueRule: dueRule ?? '—',
        hrs,
        owner,
        checklistPct,
        assignedCustomers: assignedByService.get(s.id) ?? 0,
      };
    });

    return { department: dept, items };
  }

  async getSetup(input: { departmentId: string }) {
    const tenantId = this.requireTenant();

    const dept = await this.prisma.department.findFirst({
      where: { id: input.departmentId, tenantId, deletedAt: null, isActive: true },
      select: { id: true, name: true },
    });
    if (!dept) throw new BadRequestException('Invalid departmentId');

    const services = await this.prisma.serviceCatalogItem.findMany({
      where: {
        tenantId,
        deletedAt: null,
        ...(dept.name
          ? { department: { contains: dept.name, mode: 'insensitive' as const } }
          : {}),
      },
      orderBy: { name: 'asc' },
      select: { id: true, code: true, name: true },
    });

    const setupRows = services.length
      ? await this.prisma.workflowSetupItem.findMany({
          where: { tenantId, deletedAt: null, departmentId: dept.id, serviceId: { in: services.map((s) => s.id) } },
          select: {
            serviceId: true,
            monthlyDueDate: true,
            periodicDueDates: true,
            createBeforeDays: true,
            assignToId: true,
            estimatedMin: true,
            estimatedFees: true,
            estimatedCost: true,
          },
        })
      : [];

    const byService = new Map<string, typeof setupRows[number]>();
    for (const r of setupRows) byService.set(r.serviceId, r);

    const items = services.map((s) => {
      const cfg = byService.get(s.id);
      return {
        serviceId: s.id,
        code: s.code,
        name: s.name,
        monthlyDueDate: cfg?.monthlyDueDate ?? null,
        periodicDueDates: cfg?.periodicDueDates ?? '',
        createBeforeDays: cfg?.createBeforeDays ?? null,
        assignToId: cfg?.assignToId ?? null,
        estimatedMin: cfg?.estimatedMin ?? null,
        estimatedFees: cfg?.estimatedFees?.toString?.() ?? null,
        estimatedCost: cfg?.estimatedCost?.toString?.() ?? null,
      };
    });

    return { department: dept, items };
  }

  async saveSetup(dto: SaveWorkflowSetupDto) {
    const tenantId = this.requireTenant();
    const dept = await this.prisma.department.findFirst({
      where: { id: dto.departmentId, tenantId, deletedAt: null, isActive: true },
      select: { id: true, name: true },
    });
    if (!dept) throw new BadRequestException('Invalid departmentId');
    if (!dto.items || !dto.items.length) return { saved: 0 };

    const serviceIds = Array.from(new Set(dto.items.map((x) => x.serviceId)));
    const services = await this.prisma.serviceCatalogItem.findMany({
      where: { tenantId, deletedAt: null, id: { in: serviceIds } },
      select: { id: true },
    });
    if (services.length !== serviceIds.length) throw new BadRequestException('One or more serviceId is invalid');

    const assignToIds = Array.from(new Set(dto.items.map((x) => x.assignToId).filter(Boolean) as string[]));
    if (assignToIds.length) {
      const users = await this.prisma.user.findMany({
        where: { tenantId, deletedAt: null, status: 'ACTIVE', id: { in: assignToIds } },
        select: { id: true },
      });
      if (users.length !== assignToIds.length) throw new BadRequestException('One or more assignToId is invalid');
    }

    const rows = await this.prisma.$transaction(async (tx) => {
      const out = [];
      for (const item of dto.items) {
        const monthlyDueDate =
          typeof item.monthlyDueDate === 'number' && item.monthlyDueDate >= 1 && item.monthlyDueDate <= 31
            ? item.monthlyDueDate
            : null;

        const createBeforeDays = typeof item.createBeforeDays === 'number' ? item.createBeforeDays : null;
        const estimatedMin = typeof item.estimatedMin === 'number' ? item.estimatedMin : null;

        const estimatedFees =
          item.estimatedFees != null && String(item.estimatedFees).trim()
            ? new Prisma.Decimal(String(item.estimatedFees).trim())
            : null;
        const estimatedCost =
          item.estimatedCost != null && String(item.estimatedCost).trim()
            ? new Prisma.Decimal(String(item.estimatedCost).trim())
            : null;

        const row = await tx.workflowSetupItem.upsert({
          where: { tenantId_serviceId: { tenantId, serviceId: item.serviceId } },
          update: {
            departmentId: dept.id,
            monthlyDueDate,
            periodicDueDates: item.periodicDueDates?.trim() || null,
            createBeforeDays,
            assignToId: item.assignToId || null,
            estimatedMin,
            estimatedFees,
            estimatedCost,
          },
          create: {
            tenantId,
            departmentId: dept.id,
            serviceId: item.serviceId,
            monthlyDueDate,
            periodicDueDates: item.periodicDueDates?.trim() || null,
            createBeforeDays,
            assignToId: item.assignToId || null,
            estimatedMin,
            estimatedFees,
            estimatedCost,
          },
          select: { id: true },
        });
        out.push(row);
      }
      return out;
    });

    return { saved: rows.length };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
