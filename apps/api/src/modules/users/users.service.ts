import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { Prisma, UserStatus } from '@prisma/client';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateUserDto } from './dto/create-user.dto';
import { ImportUsersDto } from './dto/import-users.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateMyPreferencesDto } from './dto/update-my-preferences.dto';
import { UpdateUserDto } from './dto/update-user.dto';

function dateOnly(input: Date) {
  const d = new Date(input);
  d.setHours(0, 0, 0, 0);
  return d;
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async list(input: { q?: string; status?: string; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();

    const where: Record<string, unknown> = {
      tenantId,
      deletedAt: null,
      ...(input.status ? { status: input.status } : {}),
    };

    if (input.q) {
      where.OR = [
        { name: { contains: input.q, mode: 'insensitive' } },
        { email: { contains: input.q, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.user.count({ where: where as never }),
      this.prisma.user.findMany({
        where: where as never,
        orderBy: { updatedAt: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          email: true,
          name: true,
          status: true,
          canLogin: true,
          phone: true,
          designation: true,
          employeeCode: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          reportingTo: { select: { id: true, name: true, email: true } },
          workingUnder: { select: { id: true, name: true, email: true } },
        },
      }),
    ]);

    const userIds = items.map((u) => u.id);
    const activeTaskGroups = userIds.length
      ? await this.prisma.task.groupBy({
          by: ['assigneeId'],
          where: {
            tenantId,
            deletedAt: null,
            assigneeId: { in: userIds },
            status: { notIn: ['CLOSED', 'COMPLETED'] },
          },
          _count: { _all: true },
        })
      : [];

    const activeByUser = new Map<string, number>();
    for (const g of activeTaskGroups) {
      if (g.assigneeId) activeByUser.set(g.assigneeId, g._count._all);
    }

    return {
      total,
      items: items.map((u) => ({
        ...u,
        activeTasks: activeByUser.get(u.id) ?? 0,
      })),
    };
  }

  async pick(input: { q?: string; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();
    const where: Record<string, unknown> = {
      tenantId,
      deletedAt: null,
      status: 'ACTIVE',
    };
    if (input.q) {
      where.OR = [
        { name: { contains: input.q, mode: 'insensitive' } },
        { email: { contains: input.q, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.user.count({ where: where as never }),
      this.prisma.user.findMany({
        where: where as never,
        orderBy: { name: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: { id: true, name: true, email: true, designation: true },
      }),
    ]);

    return { total, items };
  }

  async summary() {
    const tenantId = this.requireTenant();

    const [activeUsers, disabledUsers, tasksByAssignee, onLeaveUserIds] = await Promise.all([
      this.prisma.user.count({ where: { tenantId, deletedAt: null, status: 'ACTIVE' } }),
      this.prisma.user.count({ where: { tenantId, deletedAt: null, status: 'DISABLED' } }),
      this.prisma.task.groupBy({
        by: ['assigneeId'],
        where: { tenantId, deletedAt: null, status: { notIn: ['CLOSED', 'COMPLETED'] }, assigneeId: { not: null } },
        _count: { _all: true },
      }),
      this.usersOnLeaveToday(),
    ]);

    const withTasks = new Set(tasksByAssignee.map((g) => g.assigneeId).filter(Boolean) as string[]);
    const usersWithNoTasks = await this.prisma.user.count({
      where: { tenantId, deletedAt: null, status: 'ACTIVE', id: { notIn: Array.from(withTasks) } },
    });

    return {
      activeUsers,
      usersWithNoTasks,
      usersOnLeave: onLeaveUserIds.length,
      profileDisabled: disabledUsers,
    };
  }

  async create(dto: CreateUserDto) {
    const tenantId = this.requireTenant();

    const exists = await this.prisma.user.findFirst({
      where: { tenantId, email: dto.email, deletedAt: null },
      select: { id: true },
    });
    if (exists) throw new BadRequestException('Email already exists');

    const canLogin = dto.canLogin ?? true;
    const status = dto.status ?? (canLogin ? UserStatus.ACTIVE : UserStatus.DISABLED);

    const employeeCode = (dto.employeeCode ?? '').trim() || (await this.nextEmployeeCode());
    const employeeCodeExists = await this.prisma.user.findFirst({
      where: { tenantId, deletedAt: null, employeeCode },
      select: { id: true },
    });
    if (employeeCodeExists) throw new BadRequestException('Employee code already exists');

    const password =
      dto.password ??
      (canLogin
        ? `${Math.random().toString(36).slice(2, 8)}-${Math.random().toString(36).slice(2, 8)}`
        : null);

    if (canLogin && !password) throw new BadRequestException('Password required');

    const passwordHash = password ? await argon2.hash(password) : await argon2.hash(`${Date.now()}-${dto.email}`);
    const roleIds = dto.roleIds ?? [];
    if (roleIds.length) {
      const roles = await this.prisma.role.findMany({
        where: { tenantId, deletedAt: null, id: { in: roleIds } },
        select: { id: true },
      });
      if (roles.length !== roleIds.length) throw new BadRequestException('Invalid roleIds');
    }

    const ctcPerHour = dto.ctcPerHour !== undefined && dto.ctcPerHour !== '' ? Number(dto.ctcPerHour) : undefined;
    const billablePerHour = dto.billablePerHour !== undefined && dto.billablePerHour !== '' ? Number(dto.billablePerHour) : undefined;
    if (ctcPerHour !== undefined && (!Number.isFinite(ctcPerHour) || ctcPerHour < 0)) throw new BadRequestException('Invalid CTC/hrs');
    if (billablePerHour !== undefined && (!Number.isFinite(billablePerHour) || billablePerHour < 0))
      throw new BadRequestException('Invalid Billable/Hrs');

    const joinedAt = dto.joinedAt ? new Date(dto.joinedAt) : undefined;
    const leftAt = dto.leftAt ? new Date(dto.leftAt) : undefined;
    if (joinedAt && !Number.isFinite(joinedAt.getTime())) throw new BadRequestException('Invalid joining date');
    if (leftAt && !Number.isFinite(leftAt.getTime())) throw new BadRequestException('Invalid leaving date');

    const row = await this.prisma.user.create({
      data: {
        tenantId,
        email: dto.email,
        orgEmail: dto.orgEmail,
        name: dto.name,
        status,
        passwordHash,
        phone: dto.phone,
        designation: dto.designation,
        gender: dto.gender,
        employeeCode,
        ctcPerHour: ctcPerHour as never,
        billablePerHour: billablePerHour as never,
        referredBy: dto.referredBy,
        joinedAt,
        leftAt,
        reportingToId: dto.reportingToId,
        workingUnderId: dto.workingUnderId,
        canLogin,
        leadHandler: dto.leadHandler ?? false,
        onlyAssignedCustomers: dto.onlyAssignedCustomers ?? false,
        billingRegisterAssignedOnly: dto.billingRegisterAssignedOnly ?? false,
      },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        phone: true,
        designation: true,
        employeeCode: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (roleIds.length) {
      await this.prisma.userRole.createMany({
        data: roleIds.map((roleId) => ({ userId: row.id, roleId })),
        skipDuplicates: true,
      });
    }

    await this.audit.log({
      entityType: 'User',
      entityId: row.id,
      action: 'CREATE',
      metadata: { email: row.email },
    });

    return { ...row, tempPassword: dto.password ? undefined : password ?? undefined };
  }

  async update(id: string, dto: UpdateUserDto) {
    const tenantId = this.requireTenant();

    const user = await this.prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');

    if (dto.employeeCode !== undefined) {
      const employeeCode = (dto.employeeCode ?? '').trim() || null;
      if (employeeCode) {
        const exists = await this.prisma.user.findFirst({
          where: { tenantId, deletedAt: null, employeeCode, id: { not: id } },
          select: { id: true },
        });
        if (exists) throw new BadRequestException('Employee code already exists');
      }
    }

    const ctcPerHour = dto.ctcPerHour !== undefined && dto.ctcPerHour !== '' ? Number(dto.ctcPerHour) : undefined;
    const billablePerHour = dto.billablePerHour !== undefined && dto.billablePerHour !== '' ? Number(dto.billablePerHour) : undefined;
    if (ctcPerHour !== undefined && (!Number.isFinite(ctcPerHour) || ctcPerHour < 0)) throw new BadRequestException('Invalid CTC/hrs');
    if (billablePerHour !== undefined && (!Number.isFinite(billablePerHour) || billablePerHour < 0))
      throw new BadRequestException('Invalid Billable/Hrs');

    const joinedAt = dto.joinedAt === null ? null : dto.joinedAt ? new Date(dto.joinedAt) : undefined;
    const leftAt = dto.leftAt === null ? null : dto.leftAt ? new Date(dto.leftAt) : undefined;
    if (joinedAt instanceof Date && !Number.isFinite(joinedAt.getTime())) throw new BadRequestException('Invalid joining date');
    if (leftAt instanceof Date && !Number.isFinite(leftAt.getTime())) throw new BadRequestException('Invalid leaving date');

    const row = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.email ? { email: dto.email } : {}),
        ...(dto.orgEmail !== undefined ? { orgEmail: dto.orgEmail } : {}),
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.designation !== undefined ? { designation: dto.designation } : {}),
        ...(dto.gender !== undefined ? { gender: dto.gender } : {}),
        ...(dto.employeeCode !== undefined ? { employeeCode: dto.employeeCode } : {}),
        ...(dto.ctcPerHour !== undefined ? { ctcPerHour: ctcPerHour as never } : {}),
        ...(dto.billablePerHour !== undefined ? { billablePerHour: billablePerHour as never } : {}),
        ...(dto.referredBy !== undefined ? { referredBy: dto.referredBy } : {}),
        ...(dto.joinedAt !== undefined ? { joinedAt } : {}),
        ...(dto.leftAt !== undefined ? { leftAt } : {}),
        ...(dto.photoPath !== undefined ? { photoPath: dto.photoPath } : {}),
        ...(dto.addressProofPath !== undefined ? { addressProofPath: dto.addressProofPath } : {}),
        ...(dto.reportingToId !== undefined ? { reportingToId: dto.reportingToId } : {}),
        ...(dto.workingUnderId !== undefined ? { workingUnderId: dto.workingUnderId } : {}),
        ...(dto.canLogin !== undefined ? { canLogin: dto.canLogin } : {}),
        ...(dto.leadHandler !== undefined ? { leadHandler: dto.leadHandler } : {}),
        ...(dto.onlyAssignedCustomers !== undefined ? { onlyAssignedCustomers: dto.onlyAssignedCustomers } : {}),
        ...(dto.billingRegisterAssignedOnly !== undefined
          ? { billingRegisterAssignedOnly: dto.billingRegisterAssignedOnly }
          : {}),
        ...(dto.address !== undefined ? { address: dto.address } : {}),
        ...(dto.city !== undefined ? { city: dto.city } : {}),
        ...(dto.state !== undefined ? { state: dto.state } : {}),
        ...(dto.pincode !== undefined ? { pincode: dto.pincode } : {}),
        ...(dto.facebook !== undefined ? { facebook: dto.facebook } : {}),
        ...(dto.twitter !== undefined ? { twitter: dto.twitter } : {}),
        ...(dto.linkedin !== undefined ? { linkedin: dto.linkedin } : {}),
        ...(dto.youtube !== undefined ? { youtube: dto.youtube } : {}),
      },
      select: {
        id: true,
        email: true,
        orgEmail: true,
        name: true,
        status: true,
        phone: true,
        designation: true,
        employeeCode: true,
        ctcPerHour: true,
        billablePerHour: true,
        referredBy: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    await this.audit.log({
      entityType: 'User',
      entityId: row.id,
      action: 'UPDATE',
      metadata: { email: row.email },
    });

    return row;
  }

  async getById(id: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: {
        id: true,
        email: true,
        orgEmail: true,
        name: true,
        status: true,
        canLogin: true,
        phone: true,
        designation: true,
        gender: true,
        employeeCode: true,
        ctcPerHour: true,
        billablePerHour: true,
        referredBy: true,
        photoPath: true,
        addressProofPath: true,
        joinedAt: true,
        leftAt: true,
        reportingToId: true,
        workingUnderId: true,
        leadHandler: true,
        onlyAssignedCustomers: true,
        billingRegisterAssignedOnly: true,
        createdAt: true,
        updatedAt: true,
        roles: { select: { roleId: true, role: { select: { name: true } } } },
      },
    });
    if (!row) throw new NotFoundException('User not found');
    return {
      ...(row as any),
      roleIds: (row as any).roles.map((r: any) => r.roleId),
      roles: (row as any).roles.map((r: any) => ({ id: r.roleId, name: r.role.name })),
    };
  }

  async updateRoles(id: string, roleIds: string[]) {
    const tenantId = this.requireTenant();
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const roles = roleIds.length
      ? await this.prisma.role.findMany({
          where: { tenantId, deletedAt: null, id: { in: roleIds } },
          select: { id: true },
        })
      : [];
    if (roles.length !== roleIds.length) throw new BadRequestException('Invalid roleIds');

    await this.prisma.userRole.deleteMany({ where: { userId: id } });
    if (roleIds.length) {
      await this.prisma.userRole.createMany({
        data: roleIds.map((roleId) => ({ userId: id, roleId })),
        skipDuplicates: true,
      });
    }

    await this.audit.log({ entityType: 'User', entityId: id, action: 'UPDATE_ROLES', metadata: { roleIds } });

    return this.getById(id);
  }

  async softDelete(id: string, deletedBy: string) {
    const tenantId = this.requireTenant();
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('User not found');

    await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy, status: 'DISABLED', canLogin: false },
    });

    await this.audit.log({ entityType: 'User', entityId: id, action: 'DELETE', metadata: {} });

    return { ok: true };
  }

  async nextEmployeeCode() {
    const tenantId = this.requireTenant();
    const rows = await this.prisma.user.findMany({
      where: { tenantId, deletedAt: null, employeeCode: { not: null, startsWith: 'EMP' } },
      select: { employeeCode: true },
      orderBy: { employeeCode: 'desc' },
      take: 200,
    });

    let max = 0;
    for (const r of rows) {
      const code = r.employeeCode ?? '';
      const m = /^EMP(\d+)$/.exec(code);
      if (!m) continue;
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > max) max = n;
    }

    const next = max + 1;
    const padded = String(next).padStart(3, '0');
    return `EMP${padded}`;
  }

  async getMyPreferences(input: { userId: string }) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.user.findFirst({
      where: { id: input.userId, tenantId, deletedAt: null },
      select: { defaultLandingPath: true },
    });
    if (!row) throw new NotFoundException('User not found');
    return row;
  }

  async updateMyPreferences(input: { userId: string }, dto: UpdateMyPreferencesDto) {
    const tenantId = this.requireTenant();

    const nextPath = dto.defaultLandingPath === '' ? null : dto.defaultLandingPath ?? undefined;
    const allowed = new Set(['/app/dashboard', '/app/workflow', '/app/insights', '/app/users', '/app/leads', '/app/reports']);
    if (nextPath !== undefined && nextPath !== null && !allowed.has(nextPath))
      throw new BadRequestException('Invalid defaultLandingPath');

    const row = await this.prisma.user.update({
      where: { id: input.userId },
      data: { ...(nextPath !== undefined ? { defaultLandingPath: nextPath } : {}) },
      select: { defaultLandingPath: true },
    });

    await this.audit.log({ entityType: 'User', entityId: input.userId, action: 'UPDATE_PREFERENCES', metadata: { defaultLandingPath: row.defaultLandingPath } });

    return row;
  }

  async orgStructure() {
    const tenantId = this.requireTenant();
    const users = await this.prisma.user.findMany({
      where: { tenantId, deletedAt: null, status: 'ACTIVE' },
      select: { id: true, name: true, email: true, designation: true, reportingToId: true },
      orderBy: { name: 'asc' },
    });

    const byId = new Map<string, any>();
    for (const u of users) byId.set(u.id, { ...u, children: [] as any[] });

    const roots: any[] = [];
    for (const u of users) {
      const node = byId.get(u.id);
      if (u.reportingToId && byId.has(u.reportingToId)) byId.get(u.reportingToId).children.push(node);
      else roots.push(node);
    }

    return { roots };
  }

  async importUsers(dto: ImportUsersDto) {
    const tenantId = this.requireTenant();
    if (!dto.items.length) throw new BadRequestException('No items');

    const existing = await this.prisma.user.findMany({
      where: { tenantId, deletedAt: null, email: { in: dto.items.map((i) => i.email) } },
      select: { email: true },
    });
    const existingSet = new Set(existing.map((u) => u.email));

    const toCreate = dto.items.filter((i) => !existingSet.has(i.email));

    const created: Array<{ id: string; email: string }> = [];
    for (const item of toCreate) {
      const password = `${Math.random().toString(36).slice(2, 8)}-${Math.random().toString(36).slice(2, 8)}`;
      const passwordHash = await argon2.hash(password);
      const row = await this.prisma.user.create({
        data: {
          tenantId,
          email: item.email,
          name: item.name,
          phone: item.phone,
          designation: item.designation,
          employeeCode: item.employeeCode,
          status: 'ACTIVE',
          canLogin: true,
          passwordHash,
        },
        select: { id: true, email: true },
      });
      created.push(row);
    }

    const allEmails = Array.from(new Set([...dto.items.map((i) => i.email), ...dto.items.map((i) => i.reportingToEmail).filter(Boolean) as string[], ...dto.items.map((i) => i.workingUnderEmail).filter(Boolean) as string[]]));
    const userByEmail = allEmails.length
      ? await this.prisma.user.findMany({ where: { tenantId, deletedAt: null, email: { in: allEmails } }, select: { id: true, email: true } })
      : [];
    const map = new Map(userByEmail.map((u) => [u.email, u.id]));

    for (const item of dto.items) {
      const id = map.get(item.email);
      if (!id) continue;
      const reportingToId = item.reportingToEmail ? map.get(item.reportingToEmail) ?? null : undefined;
      const workingUnderId = item.workingUnderEmail ? map.get(item.workingUnderEmail) ?? null : undefined;
      if (reportingToId === undefined && workingUnderId === undefined) continue;
      await this.prisma.user.update({
        where: { id },
        data: {
          ...(reportingToId !== undefined ? { reportingToId } : {}),
          ...(workingUnderId !== undefined ? { workingUnderId } : {}),
        },
      });
    }

    await this.audit.log({ entityType: 'User', entityId: 'bulk', action: 'IMPORT', metadata: { created: created.length, skipped: existingSet.size } });

    return { created: created.length, skipped: dto.items.length - toCreate.length };
  }

  async resetPassword(id: string, dto: ResetPasswordDto) {
    const tenantId = this.requireTenant();
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, email: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const passwordHash = await argon2.hash(dto.password);
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });

    await this.audit.log({
      entityType: 'User',
      entityId: id,
      action: 'RESET_PASSWORD',
      metadata: { email: user.email },
    });

    return { ok: true };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }

  private async usersOnLeaveToday() {
    const tenantId = this.requireTenant();
    const day = dateOnly(new Date());
    const next = new Date(day.getTime() + 24 * 60 * 60 * 1000);
    const rows = await this.prisma.leaveRequest.findMany({
      where: {
        tenantId,
        status: 'APPROVED',
        startDate: { lt: next },
        endDate: { gte: day },
      },
      select: { userId: true },
    });
    return Array.from(new Set(rows.map((r) => r.userId)));
  }
}
