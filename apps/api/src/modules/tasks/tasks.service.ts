import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TaskStatus } from '@prisma/client';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateTaskDto } from './dto/create-task.dto';

const allowedTransitions: Record<TaskStatus, TaskStatus[]> = {
  DRAFT: ['ASSIGNED'],
  ASSIGNED: ['IN_PROGRESS', 'PENDING_CLIENT'],
  IN_PROGRESS: ['PENDING_CLIENT', 'UNDER_REVIEW', 'COMPLETED'],
  PENDING_CLIENT: ['IN_PROGRESS', 'UNDER_REVIEW'],
  UNDER_REVIEW: ['IN_PROGRESS', 'COMPLETED', 'CLOSED'],
  COMPLETED: ['CLOSED'],
  CLOSED: [],
};

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(input: {
    q?: string;
    status?: TaskStatus;
    assigneeId?: string;
    clientId?: string;
    dueFrom?: string;
    dueTo?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();

    const where: Record<string, unknown> = {
      tenantId,
      deletedAt: null,
      ...(input.status ? { status: input.status } : {}),
      ...(input.assigneeId ? { assigneeId: input.assigneeId } : {}),
      ...(input.clientId ? { clientId: input.clientId } : {}),
    };

    if (input.q) {
      where.OR = [
        { title: { contains: input.q, mode: 'insensitive' } },
        { description: { contains: input.q, mode: 'insensitive' } },
        { client: { legalName: { contains: input.q, mode: 'insensitive' } } },
      ];
    }

    if (input.dueFrom || input.dueTo) {
      where.dueDate = {
        ...(input.dueFrom ? { gte: new Date(input.dueFrom) } : {}),
        ...(input.dueTo ? { lte: new Date(input.dueTo) } : {}),
      };
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.task.count({ where: where as never }),
      this.prisma.task.findMany({
        where: where as never,
        orderBy: [{ dueDate: 'asc' }, { updatedAt: 'desc' }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          title: true,
          status: true,
          priority: true,
          dueDate: true,
          periodLabel: true,
          client: { select: { id: true, legalName: true } },
          assignee: { select: { id: true, name: true } },
          reviewer: { select: { id: true, name: true } },
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return { total, items };
  }

  async getById(id: string) {
    const tenantId = this.requireTenant();

    const row = await this.prisma.task.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        client: true,
        assignee: { select: { id: true, name: true, email: true } },
        reviewer: { select: { id: true, name: true, email: true } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: { user: { select: { id: true, name: true } } },
        },
        reviewActions: {
          orderBy: { createdAt: 'asc' },
          include: { actor: { select: { id: true, name: true } } },
        },
        timeLogs: {
          orderBy: { startAt: 'desc' },
          take: 50,
          include: { user: { select: { id: true, name: true } } },
        },
      },
    });
    if (!row) throw new NotFoundException('Task not found');
    return row;
  }

  async create(dto: CreateTaskDto) {
    const tenantId = this.requireTenant();

    const client = await this.prisma.client.findFirst({
      where: { id: dto.clientId, tenantId, deletedAt: null },
    });
    if (!client) throw new BadRequestException('Invalid clientId');

    if (dto.assigneeId) {
      const assignee = await this.prisma.user.findFirst({
        where: {
          id: dto.assigneeId,
          tenantId,
          deletedAt: null,
          status: 'ACTIVE',
        },
      });
      if (!assignee) throw new BadRequestException('Invalid assigneeId');
    }
    if (dto.reviewerId) {
      const reviewer = await this.prisma.user.findFirst({
        where: {
          id: dto.reviewerId,
          tenantId,
          deletedAt: null,
          status: 'ACTIVE',
        },
      });
      if (!reviewer) throw new BadRequestException('Invalid reviewerId');
    }

    const row = await this.prisma.task.create({
      data: {
        tenantId,
        clientId: dto.clientId,
        serviceId: dto.serviceId,
        title: dto.title,
        description: dto.description,
        periodLabel: dto.periodLabel,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        priority: dto.priority ?? 'MEDIUM',
        status: dto.status ?? (dto.assigneeId ? 'ASSIGNED' : 'DRAFT'),
        assigneeId: dto.assigneeId,
        reviewerId: dto.reviewerId,
        estimatedMin: dto.estimatedMin,
        // sessionYear: dto.sessionYear,
        // billingCompanyId: dto.billingCompanyId,
        // fees: dto.fees,
        // excludeFromBilling: dto.excludeFromBilling ?? false,
        // startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        // billingDate: dto.billingDate ? new Date(dto.billingDate) : undefined,
      },
    });

    await this.audit.log({
      entityType: 'Task',
      entityId: row.id,
      action: 'CREATE',
      metadata: { title: row.title },
    });

    if (row.assigneeId) {
      await this.notifications.notifyUser({
        userId: row.assigneeId,
        type: 'task.assigned',
        title: 'Task assigned',
        body: row.title,
        data: { taskId: row.id },
      });
    }

    if (dto.notifications) {
      // if (dto.notifications.notifyClient) {
      //   await this.notifications.notifyClient({
      //     clientId: row.clientId,
      //     type: 'task.created',
      //     title: 'New task created',
      //     body: row.title,
      //     data: { taskId: row.id },
      //   });
      // }
    }

    return row;
  }

  async transition(id: string, next: TaskStatus) {
    const tenantId = this.requireTenant();

    const task = await this.prisma.task.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!task) throw new NotFoundException('Task not found');

    const allowed = allowedTransitions[task.status];
    if (!allowed.includes(next))
      throw new BadRequestException(
        `Invalid transition ${task.status} -> ${next}`,
      );

    const updated = await this.prisma.task.update({
      where: { id: task.id },
      data: { status: next },
    });

    await this.audit.log({
      entityType: 'Task',
      entityId: task.id,
      action: 'TRANSITION',
      metadata: { from: task.status, to: next },
    });

    if (updated.reviewerId && next === 'UNDER_REVIEW') {
      await this.notifications.notifyUser({
        userId: updated.reviewerId,
        type: 'task.review_requested',
        title: 'Review requested',
        body: updated.title,
        data: { taskId: updated.id },
      });
    }

    return updated;
  }

  async bulkUpdate(input: { ids: string[]; assigneeId?: string | null; reviewerId?: string | null; status?: TaskStatus }) {
    const tenantId = this.requireTenant();
    if (!input.ids.length) throw new BadRequestException('No ids');

    if (input.assigneeId) {
      const assignee = await this.prisma.user.findFirst({
        where: { id: input.assigneeId, tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!assignee) throw new BadRequestException('Invalid assigneeId');
    }
    if (input.reviewerId) {
      const reviewer = await this.prisma.user.findFirst({
        where: { id: input.reviewerId, tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!reviewer) throw new BadRequestException('Invalid reviewerId');
    }

    const res = await this.prisma.task.updateMany({
      where: { tenantId, deletedAt: null, id: { in: input.ids } },
      data: {
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
        ...(input.reviewerId !== undefined ? { reviewerId: input.reviewerId } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    });

    await this.audit.log({ entityType: 'Task', entityId: 'bulk', action: 'BULK_UPDATE', metadata: { count: res.count } });

    return { updated: res.count };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
