import { BadRequestException, Injectable } from '@nestjs/common';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateTimeLogDto } from './dto/create-time-log.dto';

@Injectable()
export class TimeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async listMy(input: {
    from?: string;
    to?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();

    const where: Record<string, unknown> = { tenantId, userId };
    if (input.from || input.to) {
      where.startAt = {
        ...(input.from ? { gte: new Date(input.from) } : {}),
        ...(input.to ? { lte: new Date(input.to) } : {}),
      };
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.timeLog.count({ where: where as never }),
      this.prisma.timeLog.findMany({
        where: where as never,
        orderBy: { startAt: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: { task: { select: { id: true, title: true } } },
      }),
    ]);

    return { total, items };
  }

  async create(dto: CreateTimeLogDto) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();

    const startAt = new Date(dto.startAt);
    const endAt = dto.endAt ? new Date(dto.endAt) : undefined;
    const minutes =
      dto.minutes ??
      (endAt
        ? Math.max(1, Math.round((endAt.getTime() - startAt.getTime()) / 60000))
        : undefined);

    if (!minutes)
      throw new BadRequestException(
        'minutes is required when endAt is not provided',
      );

    if (dto.taskId) {
      const task = await this.prisma.task.findFirst({
        where: { id: dto.taskId, tenantId, deletedAt: null },
      });
      if (!task) throw new BadRequestException('Invalid taskId');
    }

    const row = await this.prisma.timeLog.create({
      data: {
        tenantId,
        userId,
        taskId: dto.taskId,
        startAt,
        endAt,
        minutes,
        billable: dto.billable ?? true,
        note: dto.note,
      },
    });

    await this.audit.log({
      entityType: 'TimeLog',
      entityId: row.id,
      action: 'CREATE',
      metadata: { minutes: row.minutes },
    });

    return row;
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }

  private requireUser() {
    const userId = this.ctx.get().userId;
    if (!userId) throw new BadRequestException('User context missing');
    return userId;
  }
}
