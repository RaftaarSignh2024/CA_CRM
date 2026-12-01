import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, TaskPriority, TaskStatus } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';

function isClosed(s: TaskStatus) {
  return s === 'CLOSED' || s === 'COMPLETED';
}

function isOpen(s: TaskStatus) {
  return !isClosed(s);
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function startOfWeek(d: Date) {
  const x = startOfDay(d);
  const day = x.getDay(); // 0=Sun
  const diff = day === 0 ? 6 : day - 1; // Monday as start
  x.setDate(x.getDate() - diff);
  return x;
}

function endOfWeek(d: Date) {
  const s = startOfWeek(d);
  const e = new Date(s);
  e.setDate(e.getDate() + 6);
  return endOfDay(e);
}

@Injectable()
export class TaskboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  async periods() {
    const tenantId = this.requireTenant();
    const rows = await this.prisma.task.findMany({
      where: { tenantId, deletedAt: null, periodLabel: { not: null } },
      distinct: ['periodLabel'],
      select: { periodLabel: true },
      orderBy: { periodLabel: 'asc' },
      take: 200,
    });
    return rows.map((r) => r.periodLabel).filter(Boolean) as string[];
  }

  async birdEyeSummary(input: {
    includePlannedInWip: boolean;
    periodLabel?: string;
    taskIdQ?: string;
    customerQ?: string;
    status?: string;
    priority?: string;
    dueMonth?: string;
  }) {
    const tenantId = this.requireTenant();
    const now = new Date();

    const dueMonth = input.dueMonth?.trim();
    const monthFrom =
      dueMonth && /^\d{4}-\d{2}$/.test(dueMonth) ? new Date(`${dueMonth}-01T00:00:00.000Z`) : null;
    const monthTo = monthFrom
      ? (() => {
          const x = new Date(monthFrom);
          x.setUTCMonth(x.getUTCMonth() + 1);
          x.setUTCDate(0);
          x.setUTCHours(23, 59, 59, 999);
          return x;
        })()
      : null;

    const where: Prisma.TaskWhereInput = {
      tenantId,
      deletedAt: null,
      ...(input.periodLabel ? { periodLabel: input.periodLabel } : {}),
      ...(input.taskIdQ ? { id: { contains: input.taskIdQ } } : {}),
      ...(input.customerQ
        ? { client: { legalName: { contains: input.customerQ, mode: 'insensitive' } } }
        : {}),
      ...(monthFrom && monthTo ? { dueDate: { gte: monthFrom, lte: monthTo } } : {}),
    };

    if (input.status && input.status !== 'ALL') {
      where.status = input.status as any;
    }
    if (input.priority && input.priority !== 'ALL') {
      where.priority = input.priority as any;
    }

    const tasks = await this.prisma.task.findMany({
      where,
      select: { id: true, status: true, dueDate: true, serviceId: true },
      take: 20000,
      orderBy: { updatedAt: 'desc' },
    });

    const serviceIds = Array.from(new Set(tasks.map((t) => t.serviceId).filter(Boolean) as string[]));
    const services = serviceIds.length
      ? await this.prisma.serviceCatalogItem.findMany({
          where: { tenantId, deletedAt: null, id: { in: serviceIds } },
          select: { id: true, name: true },
        })
      : [];
    const nameByService = new Map(services.map((s) => [s.id, s.name]));

    const byService = new Map<string, { wip: number; overdue: number; closed: number; total: number }>();
    const keyFor = (serviceId: string | null) => serviceId ?? 'uncategorized';

    for (const t of tasks) {
      const key = keyFor(t.serviceId);
      const curr = byService.get(key) ?? { wip: 0, overdue: 0, closed: 0, total: 0 };
      curr.total += 1;

      if (isClosed(t.status)) curr.closed += 1;
      else {
        const include = input.includePlannedInWip ? true : t.status !== 'DRAFT';
        if (include) curr.wip += 1;
        if (include && t.dueDate && t.dueDate.getTime() < now.getTime()) curr.overdue += 1;
      }

      byService.set(key, curr);
    }

    const items = Array.from(byService.entries())
      .map(([id, v]) => ({
        id,
        name: id === 'uncategorized' ? 'Uncategorized' : nameByService.get(id) ?? '—',
        wip: v.wip,
        overdue: v.overdue,
        closed: v.closed,
        total: v.total,
      }))
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

    return { items };
  }

  async birdEyeTasks(input: {
    serviceId?: string;
    includePlannedInWip: boolean;
    excludeClosed: boolean;
    periodLabel?: string;
    taskIdQ?: string;
    customerQ?: string;
    status?: string;
    priority?: string;
    dueMonth?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();

    const dueMonth = input.dueMonth?.trim();
    const dueFrom =
      dueMonth && /^\d{4}-\d{2}$/.test(dueMonth) ? new Date(`${dueMonth}-01T00:00:00.000Z`) : null;
    const dueTo = dueFrom
      ? (() => {
          const x = new Date(dueFrom);
          x.setUTCMonth(x.getUTCMonth() + 1);
          x.setUTCDate(0);
          x.setUTCHours(23, 59, 59, 999);
          return x;
        })()
      : null;

    const where: Prisma.TaskWhereInput = {
      tenantId,
      deletedAt: null,
      ...(input.serviceId && input.serviceId !== 'uncategorized'
        ? { serviceId: input.serviceId }
        : input.serviceId === 'uncategorized'
          ? { serviceId: null }
          : {}),
      ...(input.periodLabel ? { periodLabel: input.periodLabel } : {}),
      ...(input.taskIdQ ? { id: { contains: input.taskIdQ } } : {}),
      ...(input.customerQ
        ? { client: { legalName: { contains: input.customerQ, mode: 'insensitive' } } }
        : {}),
      ...(dueFrom && dueTo ? { dueDate: { gte: dueFrom, lte: dueTo } } : {}),
    };

    if (input.status && input.status !== 'ALL') {
      where.status = input.status as any;
    }
    if (input.priority && input.priority !== 'ALL') {
      where.priority = input.priority as any;
    }

    if (input.excludeClosed) {
      if (!input.status || input.status === 'ALL') {
        where.status = { notIn: ['CLOSED', 'COMPLETED'] };
        if (!input.includePlannedInWip) where.status = { notIn: ['CLOSED', 'COMPLETED', 'DRAFT'] };
      }
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.task.count({ where }),
      this.prisma.task.findMany({
        where,
        orderBy: [{ dueDate: 'asc' }, { updatedAt: 'desc' }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          title: true,
          priority: true,
          status: true,
          dueDate: true,
          client: { select: { id: true, legalName: true } },
          service: { select: { id: true, name: true } },
        },
      }),
    ]);

    const taskIds = items.map((t) => t.id);
    const timeGroups = taskIds.length
      ? await this.prisma.timeLog.groupBy({
          by: ['taskId'],
          where: { tenantId, taskId: { in: taskIds } },
          _sum: { minutes: true },
        })
      : [];
    const minsByTask = new Map(timeGroups.map((g) => [g.taskId, g._sum.minutes ?? 0]));

    return {
      total,
      items: items.map((t) => ({
        ...t,
        minutesSpent: minsByTask.get(t.id) ?? 0,
      })),
    };
  }

  async birdEyeExport(input: {
    serviceId?: string;
    includePlannedInWip: boolean;
    excludeClosed: boolean;
    periodLabel?: string;
    taskIdQ?: string;
    customerQ?: string;
    status?: string;
    priority?: string;
    dueMonth?: string;
  }) {
    const tenantId = this.requireTenant();

    const dueMonth = input.dueMonth?.trim();
    const monthFrom =
      dueMonth && /^\d{4}-\d{2}$/.test(dueMonth) ? new Date(`${dueMonth}-01T00:00:00.000Z`) : null;
    const monthTo = monthFrom
      ? (() => {
          const x = new Date(monthFrom);
          x.setUTCMonth(x.getUTCMonth() + 1);
          x.setUTCDate(0);
          x.setUTCHours(23, 59, 59, 999);
          return x;
        })()
      : null;

    const where: Prisma.TaskWhereInput = {
      tenantId,
      deletedAt: null,
      ...(input.serviceId && input.serviceId !== 'uncategorized'
        ? { serviceId: input.serviceId }
        : input.serviceId === 'uncategorized'
          ? { serviceId: null }
          : {}),
      ...(input.periodLabel ? { periodLabel: input.periodLabel } : {}),
      ...(input.taskIdQ ? { id: { contains: input.taskIdQ } } : {}),
      ...(input.customerQ
        ? { client: { legalName: { contains: input.customerQ, mode: 'insensitive' } } }
        : {}),
      ...(monthFrom && monthTo ? { dueDate: { gte: monthFrom, lte: monthTo } } : {}),
    };

    if (input.status && input.status !== 'ALL') where.status = input.status as any;
    if (input.priority && input.priority !== 'ALL') where.priority = input.priority as any;

    if (input.excludeClosed) {
      if (!input.status || input.status === 'ALL') {
        where.status = { notIn: ['CLOSED', 'COMPLETED'] };
        if (!input.includePlannedInWip) where.status = { notIn: ['CLOSED', 'COMPLETED', 'DRAFT'] };
      }
    }

    const items = await this.prisma.task.findMany({
      where,
      orderBy: [{ dueDate: 'asc' }, { updatedAt: 'desc' }],
      take: 20000,
      select: {
        id: true,
        title: true,
        priority: true,
        status: true,
        dueDate: true,
        client: { select: { id: true, legalName: true } },
        service: { select: { id: true, name: true } },
      },
    });

    const taskIds = items.map((t) => t.id);
    const timeGroups = taskIds.length
      ? await this.prisma.timeLog.groupBy({
          by: ['taskId'],
          where: { tenantId, taskId: { in: taskIds } },
          _sum: { minutes: true },
        })
      : [];
    const minsByTask = new Map(timeGroups.map((g) => [g.taskId, g._sum.minutes ?? 0]));

    return {
      total: items.length,
      items: items.map((t) => ({
        ...t,
        minutesSpent: minsByTask.get(t.id) ?? 0,
      })),
    };
  }

  async listView(input: {
    includePlannedInWip: boolean;
    excludeClosed: boolean;
    duePreset?: 'THIS_WEEK' | 'OVERDUE' | 'DUE_TODAY' | 'DUE_TOMORROW' | 'ALL';
    periodLabel?: string;
    serviceId?: string;
    taskIdQ?: string;
    customerQ?: string;
    status?: string;
    priority?: string;
    dueMonth?: string;
    sortBy?: 'DUE_DATE' | 'PRIORITY' | 'UPDATED';
    sortDir?: 'ASC' | 'DESC';
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();
    const now = new Date();

    const where: Prisma.TaskWhereInput = {
      tenantId,
      deletedAt: null,
      ...(input.periodLabel ? { periodLabel: input.periodLabel } : {}),
      ...(input.taskIdQ ? { id: { contains: input.taskIdQ } } : {}),
      ...(input.customerQ
        ? { client: { legalName: { contains: input.customerQ, mode: 'insensitive' } } }
        : {}),
      ...(input.serviceId && input.serviceId !== 'ALL'
        ? input.serviceId === 'uncategorized'
          ? { serviceId: null }
          : { serviceId: input.serviceId }
        : {}),
    };

    const dueMonth = input.dueMonth?.trim();
    const monthFrom =
      dueMonth && /^\d{4}-\d{2}$/.test(dueMonth) ? new Date(`${dueMonth}-01T00:00:00.000Z`) : null;
    const monthTo = monthFrom
      ? (() => {
          const x = new Date(monthFrom);
          x.setUTCMonth(x.getUTCMonth() + 1);
          x.setUTCDate(0);
          x.setUTCHours(23, 59, 59, 999);
          return x;
        })()
      : null;

    if (monthFrom && monthTo) where.dueDate = { gte: monthFrom, lte: monthTo };

    if (input.status && input.status !== 'ALL') {
      where.status = input.status as any;
    }
    if (input.priority && input.priority !== 'ALL') {
      where.priority = input.priority as any;
    }

    const statusNotIn: TaskStatus[] = [];
    if (!input.status || input.status === 'ALL') {
      if (input.excludeClosed) statusNotIn.push('CLOSED', 'COMPLETED');
      if (!input.includePlannedInWip) statusNotIn.push('DRAFT');
    }
    if (statusNotIn.length) where.status = { notIn: Array.from(new Set(statusNotIn)) };

    if (!monthFrom) {
      let dueFrom: Date | null = null;
      let dueTo: Date | null = null;
      const preset = input.duePreset ?? 'ALL';
      if (preset === 'THIS_WEEK') {
        dueFrom = startOfWeek(now);
        dueTo = endOfWeek(now);
      } else if (preset === 'OVERDUE') {
        dueTo = endOfDay(new Date(now));
      } else if (preset === 'DUE_TODAY') {
        dueFrom = startOfDay(now);
        dueTo = endOfDay(now);
      } else if (preset === 'DUE_TOMORROW') {
        const t = new Date(now);
        t.setDate(t.getDate() + 1);
        dueFrom = startOfDay(t);
        dueTo = endOfDay(t);
      }
      if (dueFrom || dueTo) {
        where.dueDate = {
          ...(dueFrom ? { gte: dueFrom } : {}),
          ...(dueTo ? { lte: dueTo } : {}),
        };
      }
    }

    const orderBy: Prisma.TaskOrderByWithRelationInput[] = [];
    const dir = (input.sortDir ?? 'DESC').toLowerCase() as 'asc' | 'desc';
    const sortBy = input.sortBy ?? 'DUE_DATE';
    if (sortBy === 'PRIORITY') orderBy.push({ priority: dir });
    else if (sortBy === 'UPDATED') orderBy.push({ updatedAt: dir });
    else orderBy.push({ dueDate: dir });
    orderBy.push({ updatedAt: 'desc' });

    const [total, items] = await this.prisma.$transaction([
      this.prisma.task.count({ where }),
      this.prisma.task.findMany({
        where,
        orderBy,
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          title: true,
          dueDate: true,
          priority: true,
          status: true,
          client: { select: { id: true, legalName: true } },
          service: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true } },
          reviewer: { select: { id: true, name: true } },
        },
      }),
    ]);

    const dueThisWeekWhere: Prisma.TaskWhereInput = { ...where };
    dueThisWeekWhere.dueDate = { gte: startOfWeek(now), lte: endOfWeek(now) };
    const dueThisWeekCount = await this.prisma.task.count({ where: dueThisWeekWhere });

    return { total, items, meta: { dueThisWeekCount } };
  }

  async listViewExport(input: {
    includePlannedInWip: boolean;
    excludeClosed: boolean;
    duePreset?: 'THIS_WEEK' | 'OVERDUE' | 'DUE_TODAY' | 'DUE_TOMORROW' | 'ALL';
    periodLabel?: string;
    serviceId?: string;
    taskIdQ?: string;
    customerQ?: string;
    status?: string;
    priority?: string;
    dueMonth?: string;
    sortBy?: 'DUE_DATE' | 'PRIORITY' | 'UPDATED';
    sortDir?: 'ASC' | 'DESC';
  }) {
    const tenantId = this.requireTenant();
    const now = new Date();

    const where: Prisma.TaskWhereInput = {
      tenantId,
      deletedAt: null,
      ...(input.periodLabel ? { periodLabel: input.periodLabel } : {}),
      ...(input.taskIdQ ? { id: { contains: input.taskIdQ } } : {}),
      ...(input.customerQ
        ? { client: { legalName: { contains: input.customerQ, mode: 'insensitive' } } }
        : {}),
      ...(input.serviceId && input.serviceId !== 'ALL'
        ? input.serviceId === 'uncategorized'
          ? { serviceId: null }
          : { serviceId: input.serviceId }
        : {}),
    };

    const dueMonth = input.dueMonth?.trim();
    const monthFrom =
      dueMonth && /^\d{4}-\d{2}$/.test(dueMonth) ? new Date(`${dueMonth}-01T00:00:00.000Z`) : null;
    const monthTo = monthFrom
      ? (() => {
          const x = new Date(monthFrom);
          x.setUTCMonth(x.getUTCMonth() + 1);
          x.setUTCDate(0);
          x.setUTCHours(23, 59, 59, 999);
          return x;
        })()
      : null;
    if (monthFrom && monthTo) where.dueDate = { gte: monthFrom, lte: monthTo };

    if (input.status && input.status !== 'ALL') where.status = input.status as any;
    if (input.priority && input.priority !== 'ALL') where.priority = input.priority as any;

    const statusNotIn: TaskStatus[] = [];
    if (!input.status || input.status === 'ALL') {
      if (input.excludeClosed) statusNotIn.push('CLOSED', 'COMPLETED');
      if (!input.includePlannedInWip) statusNotIn.push('DRAFT');
    }
    if (statusNotIn.length) where.status = { notIn: Array.from(new Set(statusNotIn)) };

    if (!monthFrom) {
      let dueFrom: Date | null = null;
      let dueTo: Date | null = null;
      const preset = input.duePreset ?? 'ALL';
      if (preset === 'THIS_WEEK') {
        dueFrom = startOfWeek(now);
        dueTo = endOfWeek(now);
      } else if (preset === 'OVERDUE') {
        dueTo = endOfDay(new Date(now));
      } else if (preset === 'DUE_TODAY') {
        dueFrom = startOfDay(now);
        dueTo = endOfDay(now);
      } else if (preset === 'DUE_TOMORROW') {
        const t = new Date(now);
        t.setDate(t.getDate() + 1);
        dueFrom = startOfDay(t);
        dueTo = endOfDay(t);
      }
      if (dueFrom || dueTo) {
        where.dueDate = {
          ...(dueFrom ? { gte: dueFrom } : {}),
          ...(dueTo ? { lte: dueTo } : {}),
        };
      }
    }

    const orderBy: Prisma.TaskOrderByWithRelationInput[] = [];
    const dir = (input.sortDir ?? 'DESC').toLowerCase() as 'asc' | 'desc';
    const sortBy = input.sortBy ?? 'DUE_DATE';
    if (sortBy === 'PRIORITY') orderBy.push({ priority: dir });
    else if (sortBy === 'UPDATED') orderBy.push({ updatedAt: dir });
    else orderBy.push({ dueDate: dir });
    orderBy.push({ updatedAt: 'desc' });

    const items = await this.prisma.task.findMany({
      where,
      orderBy,
      take: 20000,
      select: {
        id: true,
        title: true,
        dueDate: true,
        priority: true,
        status: true,
        client: { select: { id: true, legalName: true } },
        service: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
        reviewer: { select: { id: true, name: true } },
      },
    });

    return { total: items.length, items };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
