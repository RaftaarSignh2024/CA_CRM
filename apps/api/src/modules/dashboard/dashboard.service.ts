import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  async summary() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const afterTomorrow = new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000);
    const trendFrom = new Date(today.getTime() - 13 * 24 * 60 * 60 * 1000);

    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const nextMonthStart = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));

    const [
      clientsTotal,
      activeTasks,
      overdueTasks,
      closedTasks,
      dueToday,
      dueTomorrow,
      tasksDueTodayCount,
      tasksDueTomorrowCount,
      tasksDueThisMonthCount,
      tasksClosedTodayCount,
      tasksClosedThisWeekCount,
      tasksClosedThisMonthCount,
      timeToday,
      timeWeek,
      timeMonth,
      newTasksTodayCount,
      newTasksWeekCount,
      newTasksMonthCount,
      invoicesThisWeekCount,
      invoicesThisWeekAmount,
      invoicesMonthAmount,
      receiptsTodayAmount,
      receiptsWeekAmount,
      receiptsMonthAmount,
    ] = await this.prisma.$transaction([
      this.prisma.client.count({ where: { tenantId, deletedAt: null } }),
      this.prisma.task.count({
        where: {
          tenantId,
          deletedAt: null,
          status: { notIn: ['CLOSED', 'COMPLETED'] },
        },
      }),
      this.prisma.task.count({
        where: {
          tenantId,
          deletedAt: null,
          status: { notIn: ['CLOSED', 'COMPLETED'] },
          dueDate: { lt: new Date() },
        },
      }),
      this.prisma.task.count({
        where: { tenantId, deletedAt: null, status: 'CLOSED' },
      }),
      this.prisma.task.findMany({
        where: {
          tenantId,
          deletedAt: null,
          dueDate: { gte: today, lt: tomorrow },
        },
        orderBy: { dueDate: 'asc' },
        take: 20,
        select: {
          id: true,
          title: true,
          dueDate: true,
          status: true,
          feeAmount: true,
          assignee: { select: { id: true, name: true } },
          client: { select: { id: true, legalName: true } },
        },
      }),
      this.prisma.task.findMany({
        where: {
          tenantId,
          deletedAt: null,
          dueDate: {
            gte: tomorrow,
            lt: afterTomorrow,
          },
        },
        orderBy: { dueDate: 'asc' },
        take: 20,
        select: {
          id: true,
          title: true,
          dueDate: true,
          status: true,
          feeAmount: true,
          assignee: { select: { id: true, name: true } },
          client: { select: { id: true, legalName: true } },
        },
      }),
      this.prisma.task.count({
        where: { tenantId, deletedAt: null, dueDate: { gte: today, lt: tomorrow } },
      }),
      this.prisma.task.count({
        where: { tenantId, deletedAt: null, dueDate: { gte: tomorrow, lt: afterTomorrow } },
      }),
      this.prisma.task.count({
        where: { tenantId, deletedAt: null, dueDate: { gte: monthStart, lt: nextMonthStart } },
      }),
      this.prisma.task.count({
        where: { tenantId, deletedAt: null, status: { in: ['COMPLETED', 'CLOSED'] }, updatedAt: { gte: today, lt: tomorrow } },
      }),
      this.prisma.task.count({
        where: { tenantId, deletedAt: null, status: { in: ['COMPLETED', 'CLOSED'] }, updatedAt: { gte: weekStart, lt: afterTomorrow } },
      }),
      this.prisma.task.count({
        where: { tenantId, deletedAt: null, status: { in: ['COMPLETED', 'CLOSED'] }, updatedAt: { gte: monthStart, lt: nextMonthStart } },
      }),
      this.prisma.timeLog.aggregate({
        where: { tenantId, startAt: { gte: today, lt: tomorrow } },
        _sum: { minutes: true },
      }),
      this.prisma.timeLog.aggregate({
        where: { tenantId, startAt: { gte: weekStart, lt: afterTomorrow } },
        _sum: { minutes: true },
      }),
      this.prisma.timeLog.aggregate({
        where: { tenantId, startAt: { gte: monthStart, lt: nextMonthStart } },
        _sum: { minutes: true },
      }),
      this.prisma.task.count({ where: { tenantId, deletedAt: null, createdAt: { gte: today, lt: tomorrow } } }),
      this.prisma.task.count({ where: { tenantId, deletedAt: null, createdAt: { gte: weekStart, lt: afterTomorrow } } }),
      this.prisma.task.count({ where: { tenantId, deletedAt: null, createdAt: { gte: monthStart, lt: nextMonthStart } } }),
      this.prisma.invoice.count({ where: { tenantId, deletedAt: null, invoiceDate: { gte: weekStart, lt: afterTomorrow } } }),
      this.prisma.invoiceLine.aggregate({
        where: { tenantId, invoice: { tenantId, deletedAt: null, invoiceDate: { gte: weekStart, lt: afterTomorrow } } },
        _sum: { amount: true },
      }),
      this.prisma.invoiceLine.aggregate({
        where: { tenantId, invoice: { tenantId, deletedAt: null, invoiceDate: { gte: monthStart, lt: nextMonthStart } } },
        _sum: { amount: true },
      }),
      this.prisma.receipt.aggregate({
        where: { tenantId, receiptDate: { gte: today, lt: tomorrow } },
        _sum: { amount: true },
      }),
      this.prisma.receipt.aggregate({
        where: { tenantId, receiptDate: { gte: weekStart, lt: afterTomorrow } },
        _sum: { amount: true },
      }),
      this.prisma.receipt.aggregate({
        where: { tenantId, receiptDate: { gte: monthStart, lt: nextMonthStart } },
        _sum: { amount: true },
      }),
    ]);

    const statusRows = await this.prisma.$queryRaw<Array<{ status: string; count: number }>>(Prisma.sql`
      SELECT t."status" AS status, COUNT(*)::int AS count
      FROM "Task" t
      WHERE t."tenantId" = ${tenantId}
        AND t."deletedAt" IS NULL
      GROUP BY t."status"
      ORDER BY t."status" ASC
    `);

    const assigneeRows = await this.prisma.$queryRaw<Array<{ assigneeId: string | null; count: number }>>(Prisma.sql`
      SELECT t."assigneeId" AS "assigneeId", COUNT(*)::int AS count
      FROM "Task" t
      WHERE t."tenantId" = ${tenantId}
        AND t."deletedAt" IS NULL
        AND t."status" <> 'CLOSED'
      GROUP BY t."assigneeId"
      ORDER BY count DESC
    `);

    const trendRows = await this.prisma.$queryRaw<
      Array<{ day: Date; count: number }>
    >(Prisma.sql`
      SELECT date_trunc('day', t."updatedAt")::date AS day, COUNT(*)::int AS count
      FROM "Task" t
      WHERE t."tenantId" = ${tenantId}
        AND t."deletedAt" IS NULL
        AND t."status" IN ('COMPLETED', 'CLOSED')
        AND t."updatedAt" >= ${trendFrom}
      GROUP BY day
      ORDER BY day ASC
    `);

    const assigneeIds = assigneeRows.map((g) => g.assigneeId).filter((v): v is string => !!v);

    const assignees = assigneeIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: assigneeIds }, tenantId, deletedAt: null },
          select: { id: true, name: true },
        })
      : [];
    const assigneeNameById = new Map(assignees.map((u) => [u.id, u.name]));

    return {
      cards: {
        activeTasks,
        overdueTasks,
        closedTasks,
        totalDsc: 0,
      },
      meta: {
        clientsTotal,
      },
      due: {
        today: dueToday.map((t) => ({
          ...t,
          dueDate: t.dueDate,
          feeAmount: t.feeAmount,
          assignee: t.assignee,
        })),
        tomorrow: dueTomorrow.map((t) => ({
          ...t,
          dueDate: t.dueDate,
          feeAmount: t.feeAmount,
          assignee: t.assignee,
        })),
      },
      quick: {
        tasksDueToday: tasksDueTodayCount,
        tasksDueTomorrow: tasksDueTomorrowCount,
        tasksDueThisMonth: tasksDueThisMonthCount,
        tasksClosedToday: tasksClosedTodayCount,
        tasksClosedThisWeek: tasksClosedThisWeekCount,
        tasksClosedThisMonth: tasksClosedThisMonthCount,
        hrsLoggedToday: Math.round(((timeToday._sum.minutes ?? 0) / 60) * 10) / 10,
        hrsLoggedThisWeek: Math.round(((timeWeek._sum.minutes ?? 0) / 60) * 10) / 10,
        hrsLoggedThisMonth: Math.round(((timeMonth._sum.minutes ?? 0) / 60) * 10) / 10,
        newTasksToday: newTasksTodayCount,
        newTasksThisWeek: newTasksWeekCount,
        newTasksThisMonth: newTasksMonthCount,
        newTasksWorthToday: 0,
        newTasksWorthThisWeek: 0,
        newTasksWorthThisMonth: 0,
        newBillsThisWeek: invoicesThisWeekCount,
        billsDueThisWeek: 0,
        billsDueThisMonth: 0,
        collectionsToday: Number(receiptsTodayAmount._sum.amount ?? 0),
        collectionsThisWeek: Number(receiptsWeekAmount._sum.amount ?? 0),
        collectionsThisMonth: Number(receiptsMonthAmount._sum.amount ?? 0),
        businessTillDate: Number(invoicesMonthAmount._sum.amount ?? 0),
        billingTillDateIncludingTax: Number(invoicesMonthAmount._sum.amount ?? 0),
        collectionTillDate: Number(receiptsMonthAmount._sum.amount ?? 0),
        teamCostTillDate: 0,
        dscExpiringToday: 0,
        dscExpiringThisWeek: 0,
        dscExpiringThisMonth: 0,
      },
      analytics: {
        tasksByStatus: statusRows.map((g) => ({ status: g.status, count: g.count })),
        openTasksByAssignee: assigneeRows
          .filter((g) => !!g.assigneeId)
          .map((g) => ({
            assigneeId: g.assigneeId as string,
            assigneeName: assigneeNameById.get(g.assigneeId as string) ?? '—',
            count: g.count,
          }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8),
        completedTrend: trendRows.map((r) => ({ day: r.day, count: r.count })),
      },
    };
  }
}
