import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RbacService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  private readonly defaultPermissions: Array<{ key: string; description: string }> = [
    { key: 'dashboard.read', description: 'View dashboard and insights' },
    { key: 'workflow.read', description: 'View workflow and work categories' },
    { key: 'clients.read', description: 'View clients' },
    { key: 'clients.write', description: 'Create/update clients' },
    { key: 'tasks.read', description: 'View tasks' },
    { key: 'tasks.write', description: 'Create/update tasks' },
    { key: 'billing.read', description: 'View billing and outstanding' },
    { key: 'billing.write', description: 'Create invoices/receipts and adjustments' },
    { key: 'setup.admin', description: 'Manage master data and RBAC' },
    { key: 'audit.read', description: 'View audit logs' },
  ];

  async permissions() {
    await this.prisma.permission.createMany({
      data: this.defaultPermissions,
      skipDuplicates: true,
    });
    const rows = await this.prisma.permission.findMany({
      orderBy: { key: 'asc' },
      select: { id: true, key: true, description: true },
    });
    return { items: rows };
  }

  async listRoles() {
    const tenantId = this.requireTenant();
    const rows = await this.prisma.role.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        permissions: { select: { permission: { select: { key: true } } } },
      },
    });
    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        permissionKeys: r.permissions.map((p) => p.permission.key),
      })),
    };
  }

  async getRole(id: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.role.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: {
        id: true,
        name: true,
        description: true,
        permissions: { select: { permission: { select: { key: true } } } },
      },
    });
    if (!row) throw new NotFoundException('Role not found');
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      permissionKeys: row.permissions.map((p) => p.permission.key),
    };
  }

  async createRole(dto: CreateRoleDto) {
    const tenantId = this.requireTenant();

    const exists = await this.prisma.role.findFirst({
      where: { tenantId, name: dto.name, deletedAt: null },
      select: { id: true },
    });
    if (exists) throw new BadRequestException('Role name already exists');

    const permissionKeys = dto.permissionKeys ?? [];
    const permissionRows = permissionKeys.length
      ? await this.prisma.permission.findMany({
          where: { key: { in: permissionKeys } },
          select: { id: true, key: true },
        })
      : [];
    if (permissionKeys.length !== permissionRows.length) throw new BadRequestException('Invalid permissionKeys');

    const row = await this.prisma.role.create({
      data: { tenantId, name: dto.name, description: dto.description },
      select: { id: true, name: true, description: true },
    });

    if (permissionRows.length) {
      await this.prisma.rolePermission.createMany({
        data: permissionRows.map((p) => ({ roleId: row.id, permissionId: p.id })),
      });
    }

    return this.getRole(row.id);
  }

  async updateRole(id: string, dto: UpdateRoleDto) {
    const tenantId = this.requireTenant();
    const role = await this.prisma.role.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!role) throw new NotFoundException('Role not found');

    if (dto.name) {
      const exists = await this.prisma.role.findFirst({
        where: { tenantId, name: dto.name, deletedAt: null, id: { not: id } },
        select: { id: true },
      });
      if (exists) throw new BadRequestException('Role name already exists');
    }

    await this.prisma.role.update({
      where: { id },
      data: { ...(dto.name ? { name: dto.name } : {}), ...(dto.description !== undefined ? { description: dto.description } : {}) },
    });

    if (dto.permissionKeys) {
      const permissionKeys = dto.permissionKeys ?? [];
      const permissionRows = permissionKeys.length
        ? await this.prisma.permission.findMany({
            where: { key: { in: permissionKeys } },
            select: { id: true, key: true },
          })
        : [];
      if (permissionKeys.length !== permissionRows.length) throw new BadRequestException('Invalid permissionKeys');

      await this.prisma.rolePermission.deleteMany({ where: { roleId: id } });
      if (permissionRows.length) {
        await this.prisma.rolePermission.createMany({
          data: permissionRows.map((p) => ({ roleId: id, permissionId: p.id })),
        });
      }
    }

    return this.getRole(id);
  }

  async deleteRole(id: string) {
    const tenantId = this.requireTenant();
    const role = await this.prisma.role.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!role) throw new NotFoundException('Role not found');

    const suffix = `__deleted__${Date.now()}`;
    const nextName = `${role.name}${suffix}`.slice(0, 200);
    await this.prisma.role.update({
      where: { id },
      data: { deletedAt: new Date(), name: nextName },
    });

    return { ok: true };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
