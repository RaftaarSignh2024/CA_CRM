import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceStatus, LeaveStatus } from '@prisma/client';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { LeaveDecisionDto } from './dto/leave-decision.dto';

function dateOnly(input: Date) {
  const d = new Date(input);
  d.setHours(0, 0, 0, 0);
  return d;
}

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async checkIn(dto: CheckInDto) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();
    const day = dateOnly(new Date());
    const now = new Date();

    const row = await this.prisma.attendanceDay.upsert({
      where: { tenantId_userId_date: { tenantId, userId, date: day } },
      update: {
        status: AttendanceStatus.PRESENT,
        checkInAt: now,
        ...(dto.note ? { note: dto.note } : {}),
      },
      create: {
        tenantId,
        userId,
        date: day,
        status: AttendanceStatus.PRESENT,
        checkInAt: now,
        note: dto.note,
      },
    });

    await this.audit.log({
      entityType: 'AttendanceDay',
      entityId: row.id,
      action: 'CHECK_IN',
      metadata: { date: day.toISOString().slice(0, 10) },
    });

    return row;
  }

  async checkOut(dto: CheckOutDto) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();
    const day = dateOnly(new Date());
    const now = new Date();

    const existing = await this.prisma.attendanceDay.findUnique({
      where: { tenantId_userId_date: { tenantId, userId, date: day } },
    });
    if (!existing) throw new BadRequestException('Not checked in');
    if (!existing.checkInAt) throw new BadRequestException('Not checked in');

    const minutes = Math.max(1, Math.round((now.getTime() - existing.checkInAt.getTime()) / 60000));

    const row = await this.prisma.attendanceDay.update({
      where: { id: existing.id },
      data: {
        checkOutAt: now,
        minutes,
        ...(dto.note ? { note: dto.note } : {}),
      },
    });

    await this.audit.log({
      entityType: 'AttendanceDay',
      entityId: row.id,
      action: 'CHECK_OUT',
      metadata: { minutes },
    });

    return row;
  }

  async myDay(date?: string) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();
    const day = dateOnly(date ? new Date(date) : new Date());

    const row = await this.prisma.attendanceDay.findUnique({
      where: { tenantId_userId_date: { tenantId, userId, date: day } },
    });

    return row ?? { tenantId, userId, date: day, status: AttendanceStatus.ABSENT };
  }

  async adminList(input: { from?: string; to?: string; userId?: string; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();

    const where: Record<string, unknown> = { tenantId };
    if (input.userId) where.userId = input.userId;
    if (input.from || input.to) {
      where.date = {
        ...(input.from ? { gte: dateOnly(new Date(input.from)) } : {}),
        ...(input.to ? { lte: dateOnly(new Date(input.to)) } : {}),
      };
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.attendanceDay.count({ where: where as never }),
      this.prisma.attendanceDay.findMany({
        where: where as never,
        orderBy: [{ date: 'desc' }, { userId: 'asc' }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
    ]);

    return { total, items };
  }

  async requestLeave(dto: CreateLeaveRequestDto) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();

    const row = await this.prisma.leaveRequest.create({
      data: {
        tenantId,
        userId,
        startDate: dateOnly(new Date(dto.startDate)),
        endDate: dateOnly(new Date(dto.endDate)),
        type: dto.type,
        reason: dto.reason,
      },
    });

    await this.audit.log({
      entityType: 'LeaveRequest',
      entityId: row.id,
      action: 'CREATE',
      metadata: { type: row.type, startDate: row.startDate.toISOString().slice(0, 10) },
    });

    return row;
  }

  async decideLeave(id: string, dto: LeaveDecisionDto) {
    const tenantId = this.requireTenant();
    const actorId = this.requireUser();

    const row = await this.prisma.leaveRequest.findFirst({ where: { id, tenantId } });
    if (!row) throw new NotFoundException('Leave request not found');

    const allowed: LeaveStatus[] = [LeaveStatus.APPROVED, LeaveStatus.REJECTED, LeaveStatus.CANCELLED];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException('Invalid status');
    }

    const updated = await this.prisma.leaveRequest.update({
      where: { id: row.id },
      data: {
        status: dto.status,
        approverId: actorId,
        decisionAt: new Date(),
      },
    });

    await this.audit.log({
      entityType: 'LeaveRequest',
      entityId: updated.id,
      action: 'DECIDE',
      metadata: { status: updated.status },
    });

    return updated;
  }

  async listLeaves() {
    const tenantId = this.requireTenant();
    return this.prisma.leaveRequest.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: {
        requester: { select: { id: true, name: true } },
        approver: { select: { id: true, name: true } },
      },
    });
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
