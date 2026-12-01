import { BadRequestException, Injectable } from '@nestjs/common';
import { DaySheetEntryType } from '@prisma/client';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateDaySheetEntryDto } from './dto/create-daysheet-entry.dto';

function dateOnly(input: Date) {
  const d = new Date(input);
  d.setHours(0, 0, 0, 0);
  return d;
}

@Injectable()
export class DaySheetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async listMy(input: { date?: string; type?: DaySheetEntryType }) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();
    const day = dateOnly(input.date ? new Date(input.date) : new Date());
    const next = new Date(day.getTime() + 24 * 60 * 60 * 1000);

    return this.prisma.daySheetEntry.findMany({
      where: {
        tenantId,
        userId,
        deletedAt: null,
        date: { gte: day, lt: next },
        ...(input.type ? { type: input.type } : {}),
      },
      orderBy: [{ startAt: 'asc' }, { createdAt: 'asc' }],
      include: {
        client: { select: { id: true, legalName: true } },
        task: { select: { id: true, title: true, status: true } },
      },
    });
  }

  async create(dto: CreateDaySheetEntryDto) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();

    if (dto.clientId) {
      const client = await this.prisma.client.findFirst({ where: { id: dto.clientId, tenantId, deletedAt: null } });
      if (!client) throw new BadRequestException('Invalid clientId');
    }
    if (dto.taskId) {
      const task = await this.prisma.task.findFirst({ where: { id: dto.taskId, tenantId, deletedAt: null } });
      if (!task) throw new BadRequestException('Invalid taskId');
    }

    const date = dateOnly(new Date(dto.date));
    const startAt = dto.startAt ? new Date(dto.startAt) : undefined;
    const endAt = dto.endAt ? new Date(dto.endAt) : undefined;
    const minutes = dto.minutes ?? (startAt && endAt ? Math.max(1, Math.round((endAt.getTime() - startAt.getTime()) / 60000)) : undefined);

    const row = await this.prisma.daySheetEntry.create({
      data: {
        tenantId,
        userId,
        date,
        type: dto.type,
        clientId: dto.clientId,
        taskId: dto.taskId,
        startAt,
        endAt,
        minutes,
        billable: dto.billable ?? (dto.type === 'BILLABLE'),
        note: dto.note,
      },
    });

    await this.audit.log({
      entityType: 'DaySheetEntry',
      entityId: row.id,
      action: 'CREATE',
      metadata: { type: row.type },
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

