import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdjustmentType, Prisma } from '@prisma/client';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateClientDto } from './dto/create-client.dto';
import { CreateClientContactDto } from './dto/create-client-contact.dto';
import { CreateClientGroupDto } from './dto/create-client-group.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { UpdateClientGroupDto } from './dto/update-client-group.dto';

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async list(input: {
    q?: string;
    startsWith?: string;
    status?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();
    const initial = (input.startsWith ?? '').trim();

    const where = {
      tenantId,
      deletedAt: null,
      ...(input.status ? { status: input.status } : {}),
      ...(initial && initial !== '*' && initial.toUpperCase() !== 'ALL'
        ? { legalName: { startsWith: initial, mode: 'insensitive' as const } }
        : {}),
      ...(input.q
        ? {
            OR: [
              {
                legalName: { contains: input.q, mode: 'insensitive' as const },
              },
              {
                tradeName: { contains: input.q, mode: 'insensitive' as const },
              },
              { pan: { contains: input.q, mode: 'insensitive' as const } },
              { gstin: { contains: input.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.client.count({ where }),
      this.prisma.client.findMany({
        where,
        orderBy: { legalName: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          legalName: true,
          tradeName: true,
          pan: true,
          gstin: true,
          cin: true,
          status: true,
          priority: true,
          industry: true,
          groupId: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return { total, items };
  }

  async listGroups() {
    const tenantId = this.requireTenant();
    await this.prisma.clientGroup.upsert({
      where: { tenantId_name: { tenantId, name: 'Default' } },
      update: {},
      create: { tenantId, name: 'Default', isActive: true },
    });

    const items = await this.prisma.clientGroup.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, head: true, rating: true, isActive: true },
    });
    return { items };
  }

  async getGroupById(id: string) {
    const tenantId = this.requireTenant();
    const row = await this.prisma.clientGroup.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: {
        id: true,
        name: true,
        rating: true,
        head: true,
        headEmail: true,
        headContactNo: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!row) throw new NotFoundException('Client group not found');
    return row;
  }

  async createGroup(dto: CreateClientGroupDto) {
    const tenantId = this.requireTenant();
    const name = dto.name.trim();
    if (!name) throw new BadRequestException('Group name is required');

    const row = await this.prisma.clientGroup.create({
      data: {
        tenantId,
        name,
        rating: dto.rating?.trim() || undefined,
        head: dto.head?.trim() || undefined,
        headEmail: dto.headEmail?.trim() || undefined,
        headContactNo: dto.headContactNo?.trim() || undefined,
        isActive: dto.isActive ?? true,
      },
    });

    await this.audit.log({
      entityType: 'ClientGroup',
      entityId: row.id,
      action: 'CREATE',
      metadata: { name: row.name },
    });

    return row;
  }

  async updateGroup(id: string, dto: UpdateClientGroupDto) {
    const tenantId = this.requireTenant();
    const existing = await this.prisma.clientGroup.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Client group not found');

    const row = await this.prisma.clientGroup.update({
      where: { id },
      data: {
        name: dto.name?.trim(),
        rating: dto.rating?.trim(),
        head: dto.head?.trim(),
        headEmail: dto.headEmail?.trim(),
        headContactNo: dto.headContactNo?.trim(),
        isActive: dto.isActive,
      },
    });

    await this.audit.log({
      entityType: 'ClientGroup',
      entityId: row.id,
      action: 'UPDATE',
    });

    return row;
  }

  async deleteGroup(id: string) {
    const tenantId = this.requireTenant();
    const existing = await this.prisma.clientGroup.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Client group not found');

    const row = await this.prisma.clientGroup.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await this.audit.log({
      entityType: 'ClientGroup',
      entityId: row.id,
      action: 'DELETE',
    });

    return { ok: true };
  }

  async listClientsByGroup(groupId: string, input: { q?: string; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();
    const group = await this.prisma.clientGroup.findFirst({
      where: { id: groupId, tenantId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!group) throw new NotFoundException('Client group not found');

    const where = {
      tenantId,
      deletedAt: null,
      groupId,
      ...(input.q
        ? {
            OR: [
              { legalName: { contains: input.q, mode: 'insensitive' as const } },
              { customerCode: { contains: input.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.client.count({ where }),
      this.prisma.client.findMany({
        where,
        orderBy: { legalName: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          customerCode: true,
          legalName: true,
          accountManager: { select: { id: true, name: true } },
          updatedAt: true,
        },
      }),
    ]);

    const clientIds = items.map((x) => x.id);
    if (!clientIds.length) return { total, group, items: [] };

    const billingRows = await this.prisma.$queryRaw<
      Array<{ clientId: string; amount: Prisma.Decimal }>
    >(Prisma.sql`
      SELECT i."clientId" as "clientId", COALESCE(SUM(l."amount"), 0) as "amount"
      FROM "InvoiceLine" l
      JOIN "Invoice" i ON i.id = l."invoiceId"
      WHERE l."tenantId" = ${tenantId}
        AND i."tenantId" = ${tenantId}
        AND i."deletedAt" IS NULL
        AND i."clientId" IN (${Prisma.join(clientIds)})
      GROUP BY i."clientId"
    `);

    const receiptRows = await this.prisma.$queryRaw<
      Array<{ clientId: string; amount: Prisma.Decimal }>
    >(Prisma.sql`
      SELECT r."clientId" as "clientId", COALESCE(SUM(r."amount"), 0) as "amount"
      FROM "Receipt" r
      WHERE r."tenantId" = ${tenantId}
        AND r."clientId" IN (${Prisma.join(clientIds)})
      GROUP BY r."clientId"
    `);

    const adjRows = await this.prisma.$queryRaw<
      Array<{ clientId: string; type: AdjustmentType; amount: Prisma.Decimal }>
    >(Prisma.sql`
      SELECT i."clientId" as "clientId", a."type" as "type", COALESCE(SUM(a."amount"), 0) as "amount"
      FROM "InvoiceAdjustment" a
      JOIN "Invoice" i ON i.id = a."invoiceId"
      WHERE a."tenantId" = ${tenantId}
        AND i."tenantId" = ${tenantId}
        AND i."deletedAt" IS NULL
        AND i."clientId" IN (${Prisma.join(clientIds)})
      GROUP BY i."clientId", a."type"
    `);

    const billingByClient = new Map<string, Prisma.Decimal>();
    for (const r of billingRows) billingByClient.set(r.clientId, new Prisma.Decimal(r.amount));

    const receiptByClient = new Map<string, Prisma.Decimal>();
    for (const r of receiptRows) receiptByClient.set(r.clientId, new Prisma.Decimal(r.amount));

    const adjByClient = new Map<string, Record<string, Prisma.Decimal>>();
    for (const r of adjRows) {
      const map = adjByClient.get(r.clientId) ?? {};
      map[String(r.type)] = new Prisma.Decimal(r.amount);
      adjByClient.set(r.clientId, map);
    }

    const d0 = () => new Prisma.Decimal(0);
    const money = (v: Prisma.Decimal) => v.toFixed(2);

    const enriched = items.map((c) => {
      const billing = billingByClient.get(c.id) ?? d0();
      const receipt = receiptByClient.get(c.id) ?? d0();
      const adj = adjByClient.get(c.id) ?? {};
      const debit = adj[String(AdjustmentType.DEBIT)] ?? d0();
      const credit = adj[String(AdjustmentType.CREDIT)] ?? d0();
      const tds = adj[String(AdjustmentType.TDS)] ?? d0();
      const waiver = adj[String(AdjustmentType.WAIVER)] ?? d0();
      const outstanding = billing.plus(debit).minus(credit).minus(receipt).minus(tds).minus(waiver);

      return {
        ...c,
        hrsSpent: '0',
        billingAmount: money(billing),
        debitNote: money(debit),
        receiptAmount: money(receipt),
        tdsDeducted: money(tds),
        waivedOff: money(waiver),
        creditNote: money(credit),
        outstanding: money(outstanding),
      };
    });

    return { total, group, items: enriched };
  }

  async lastCustomerCode() {
    const tenantId = this.requireTenant();
    const row = await this.prisma.client.findFirst({
      where: { tenantId, deletedAt: null, customerCode: { not: null } },
      orderBy: { createdAt: 'desc' },
      select: { customerCode: true },
    });
    return { last: row?.customerCode ?? null };
  }

  async index(input: {
    filter?: string;
    q?: string;
    groupId?: string;
    departmentId?: string;
    accountManagerId?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();
    const filter = String(input.filter ?? 'CUSTOMER_NAME').toUpperCase();
    const q = (input.q ?? '').trim();

    const where: any = { tenantId, deletedAt: null };

    if (filter === 'GROUP' && input.groupId) where.groupId = input.groupId;
    if (filter === 'DEPARTMENT' && input.departmentId) where.departmentId = input.departmentId;
    if (filter === 'ACCOUNT_MANAGER' && input.accountManagerId) where.accountManagerId = input.accountManagerId;

    if (q) {
      if (filter === 'CUSTOMER_NAME') where.legalName = { contains: q, mode: 'insensitive' as const };
      else if (filter === 'FILE_NUMBER') {
        where.OR = [{ pan: { contains: q, mode: 'insensitive' as const } }, { gstin: { contains: q, mode: 'insensitive' as const } }];
      } else if (filter === 'CONSTITUTION') where.constitution = { contains: q, mode: 'insensitive' as const };
      else if (filter === 'BRANCH') where.branch = { contains: q, mode: 'insensitive' as const };
      else if (filter === 'CUSTOMER_CODE') where.customerCode = { contains: q, mode: 'insensitive' as const };
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.client.count({ where }),
      this.prisma.client.findMany({
        where,
        orderBy: { legalName: 'asc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        select: {
          id: true,
          customerCode: true,
          legalName: true,
          pan: true,
          gstin: true,
          branch: true,
          constitution: true,
          group: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
          accountManager: { select: { id: true, name: true } },
          updatedAt: true,
          status: true,
        },
      }),
    ]);

    return { total, items };
  }

  async getById(id: string) {
    const tenantId = this.requireTenant();

    const row = await this.prisma.client.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        group: true,
        department: { select: { id: true, name: true } },
        accountManager: { select: { id: true, name: true, email: true } },
        contacts: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
        tags: { include: { tag: true } },
      },
    });
    if (!row) throw new NotFoundException('Client not found');

    return row;
  }

  async create(dto: CreateClientDto) {
    const tenantId = this.requireTenant();

    if (dto.groupId) {
      const group = await this.prisma.clientGroup.findFirst({
        where: { id: dto.groupId, tenantId, deletedAt: null },
      });
      if (!group) throw new BadRequestException('Invalid groupId');
    }

    if (dto.departmentId) {
      const dept = await this.prisma.department.findFirst({
        where: { id: dto.departmentId, tenantId, deletedAt: null, isActive: true },
        select: { id: true },
      });
      if (!dept) throw new BadRequestException('Invalid departmentId');
    }

    if (dto.accountManagerId) {
      const manager = await this.prisma.user.findFirst({
        where: { id: dto.accountManagerId, tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!manager) throw new BadRequestException('Invalid accountManagerId');
    }

    const row = await this.prisma.client.create({
      data: {
        tenantId,
        legalName: dto.legalName,
        tradeName: dto.tradeName,
        customerCode: dto.customerCode,
        branch: dto.branch,
        pan: dto.pan,
        gstin: dto.gstin,
        gstStateCode: dto.gstStateCode,
        cin: dto.cin,
        groupId: dto.groupId,
        departmentId: dto.departmentId,
        constitution: dto.constitution,
        address: dto.address,
        country: dto.country,
        state: dto.state,
        city: dto.city,
        zipCode: dto.zipCode,
        contactNo: dto.contactNo,
        destinationAddress: dto.destinationAddress,
        llpin: dto.llpin,
        din: dto.din,
        secondaryEmail: dto.secondaryEmail,
        additionalContactNo: dto.additionalContactNo,
        accountManagerId: dto.accountManagerId,
        profileEnabled: dto.profileEnabled ?? true,
        portalEnabled: dto.portalEnabled ?? false,
        status: dto.status ?? 'ACTIVE',
        priority: dto.priority,
        industry: dto.industry,
      },
    });

    await this.audit.log({
      entityType: 'Client',
      entityId: row.id,
      action: 'CREATE',
      metadata: { legalName: row.legalName },
    });

    return row;
  }

  async update(id: string, dto: UpdateClientDto) {
    const tenantId = this.requireTenant();

    const existing = await this.prisma.client.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Client not found');

    if (dto.groupId) {
      const group = await this.prisma.clientGroup.findFirst({
        where: { id: dto.groupId, tenantId, deletedAt: null },
      });
      if (!group) throw new BadRequestException('Invalid groupId');
    }

    if (dto.departmentId) {
      const dept = await this.prisma.department.findFirst({
        where: { id: dto.departmentId, tenantId, deletedAt: null, isActive: true },
        select: { id: true },
      });
      if (!dept) throw new BadRequestException('Invalid departmentId');
    }

    if (dto.accountManagerId) {
      const manager = await this.prisma.user.findFirst({
        where: { id: dto.accountManagerId, tenantId, deletedAt: null, status: 'ACTIVE' },
        select: { id: true },
      });
      if (!manager) throw new BadRequestException('Invalid accountManagerId');
    }

    const row = await this.prisma.client.update({
      where: { id },
      data: {
        legalName: dto.legalName,
        tradeName: dto.tradeName,
        customerCode: dto.customerCode,
        branch: dto.branch,
        pan: dto.pan,
        gstin: dto.gstin,
        gstStateCode: dto.gstStateCode,
        cin: dto.cin,
        groupId: dto.groupId,
        departmentId: dto.departmentId,
        constitution: dto.constitution,
        address: dto.address,
        country: dto.country,
        state: dto.state,
        city: dto.city,
        zipCode: dto.zipCode,
        contactNo: dto.contactNo,
        destinationAddress: dto.destinationAddress,
        llpin: dto.llpin,
        din: dto.din,
        secondaryEmail: dto.secondaryEmail,
        additionalContactNo: dto.additionalContactNo,
        accountManagerId: dto.accountManagerId,
        profileEnabled: dto.profileEnabled,
        portalEnabled: dto.portalEnabled,
        status: dto.status,
        priority: dto.priority,
        industry: dto.industry,
      },
    });

    await this.audit.log({
      entityType: 'Client',
      entityId: row.id,
      action: 'UPDATE',
    });

    return row;
  }

  async addContact(clientId: string, dto: CreateClientContactDto) {
    const tenantId = this.requireTenant();
    const client = await this.prisma.client.findFirst({
      where: { id: clientId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!client) throw new NotFoundException('Client not found');

    const row = await this.prisma.clientContact.create({
      data: {
        tenantId,
        clientId,
        name: dto.name.trim(),
        email: dto.email?.trim() || undefined,
        phone: dto.phone?.trim() || undefined,
        pan: dto.pan?.trim() || undefined,
        role: dto.role?.trim() || undefined,
      },
    });

    await this.audit.log({
      entityType: 'ClientContact',
      entityId: row.id,
      action: 'CREATE',
      metadata: { clientId },
    });

    return row;
  }

  importTemplate(type?: string) {
    const t = String(type ?? 'detailed').toLowerCase();
    const detailed = [
      'customerCode,legalName,groupName,departmentName,branch,pan,gstin,constitution,accountManagerEmail,contactFirstName,contactLastName,contactEmail,contactMobile',
      ',Example Business,Default,,,ABCDE1234F,27ABCDE1234F1Z5,,,,,',
    ].join('\n');
    const minimal = [
      'customerCode,legalName,groupName,contactFirstName,contactEmail,contactMobile',
      ',Example Business,Default,John,john@example.com,9999999999',
    ].join('\n');
    return t === 'minimal' ? minimal : detailed;
  }

  async exportCustomers(part?: string) {
    const tenantId = this.requireTenant();
    const p = Math.max(1, Number(part ?? 1) || 1);
    const pageSize = 500;
    const skip = (p - 1) * pageSize;

    const rows = await this.prisma.client.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      skip,
      take: pageSize,
      select: {
        customerCode: true,
        legalName: true,
        group: { select: { name: true } },
        department: { select: { name: true } },
        branch: true,
        pan: true,
        gstin: true,
        constitution: true,
        accountManager: { select: { email: true } },
      },
    });

    const header =
      'customerCode,legalName,groupName,departmentName,branch,pan,gstin,constitution,accountManagerEmail';
    const lines = [
      header,
      ...rows.map((r) =>
        [
          r.customerCode ?? '',
          r.legalName ?? '',
          r.group?.name ?? '',
          r.department?.name ?? '',
          r.branch ?? '',
          r.pan ?? '',
          r.gstin ?? '',
          r.constitution ?? '',
          r.accountManager?.email ?? '',
        ]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(','),
      ),
    ];
    return lines.join('\n');
  }

  async importNew(items: any[]) {
    const tenantId = this.requireTenant();
    if (!Array.isArray(items)) throw new BadRequestException('items is required');

    let created = 0;
    let skipped = 0;

    for (const raw of items) {
      const legalName = String(raw?.legalName ?? '').trim();
      if (!legalName) continue;

      const customerCode = String(raw?.customerCode ?? '').trim() || null;
      if (customerCode) {
        const exists = await this.prisma.client.findFirst({
          where: { tenantId, deletedAt: null, customerCode },
          select: { id: true },
        });
        if (exists) {
          skipped += 1;
          continue;
        }
      }

      const groupName = String(raw?.groupName ?? '').trim();
      const departmentName = String(raw?.departmentName ?? '').trim();
      const branch = String(raw?.branch ?? '').trim();

      const groupId = groupName
        ? (
            await this.prisma.clientGroup.upsert({
              where: { tenantId_name: { tenantId, name: groupName } },
              update: {},
              create: { tenantId, name: groupName },
              select: { id: true },
            })
          ).id
        : null;

      const departmentId = departmentName
        ? (
            await this.prisma.department.upsert({
              where: { tenantId_name: { tenantId, name: departmentName } },
              update: {},
              create: { tenantId, name: departmentName, isActive: true },
              select: { id: true },
            })
          ).id
        : null;

      const accountManagerEmail = String(raw?.accountManagerEmail ?? '').trim().toLowerCase();
      const accountManagerId = accountManagerEmail
        ? (
            await this.prisma.user.findFirst({
              where: { tenantId, deletedAt: null, status: 'ACTIVE', email: accountManagerEmail },
              select: { id: true },
            })
          )?.id ?? null
        : null;

      const client = await this.prisma.client.create({
        data: {
          tenantId,
          legalName,
          customerCode,
          groupId: groupId || undefined,
          departmentId: departmentId || undefined,
          branch: branch || undefined,
          pan: String(raw?.pan ?? '').trim() || undefined,
          gstin: String(raw?.gstin ?? '').trim() || undefined,
          constitution: String(raw?.constitution ?? '').trim() || undefined,
          accountManagerId: accountManagerId || undefined,
          status: 'ACTIVE',
        },
        select: { id: true },
      });

      const contactFirst = String(raw?.contactFirstName ?? '').trim();
      const contactLast = String(raw?.contactLastName ?? '').trim();
      const contactEmail = String(raw?.contactEmail ?? '').trim();
      const contactMobile = String(raw?.contactMobile ?? '').trim();
      const contactName = `${contactFirst} ${contactLast}`.trim();

      if (contactName || contactEmail || contactMobile) {
        await this.prisma.clientContact.create({
          data: {
            tenantId,
            clientId: client.id,
            name: contactName || 'Primary',
            email: contactEmail || undefined,
            phone: contactMobile || undefined,
            role: 'Primary',
          },
        });
      }

      created += 1;
    }

    await this.audit.log({
      entityType: 'Client',
      entityId: tenantId,
      action: 'IMPORT_NEW',
      metadata: { created, skipped },
    });

    return { created, skipped };
  }

  async importUpdate(items: any[]) {
    const tenantId = this.requireTenant();
    if (!Array.isArray(items)) throw new BadRequestException('items is required');

    let updated = 0;
    let skipped = 0;

    for (const raw of items) {
      const customerCode = String(raw?.customerCode ?? '').trim();
      if (!customerCode) continue;

      const client = await this.prisma.client.findFirst({
        where: { tenantId, deletedAt: null, customerCode },
        select: { id: true },
      });
      if (!client) {
        skipped += 1;
        continue;
      }

      const groupName = String(raw?.groupName ?? '').trim();
      const departmentName = String(raw?.departmentName ?? '').trim();

      const groupId = groupName
        ? (
            await this.prisma.clientGroup.upsert({
              where: { tenantId_name: { tenantId, name: groupName } },
              update: {},
              create: { tenantId, name: groupName },
              select: { id: true },
            })
          ).id
        : undefined;

      const departmentId = departmentName
        ? (
            await this.prisma.department.upsert({
              where: { tenantId_name: { tenantId, name: departmentName } },
              update: {},
              create: { tenantId, name: departmentName, isActive: true },
              select: { id: true },
            })
          ).id
        : undefined;

      const accountManagerEmail = String(raw?.accountManagerEmail ?? '').trim().toLowerCase();
      const accountManagerId = accountManagerEmail
        ? (
            await this.prisma.user.findFirst({
              where: { tenantId, deletedAt: null, status: 'ACTIVE', email: accountManagerEmail },
              select: { id: true },
            })
          )?.id ?? undefined
        : undefined;

      await this.prisma.client.update({
        where: { id: client.id },
        data: {
          legalName: String(raw?.legalName ?? '').trim() || undefined,
          groupId,
          departmentId,
          branch: String(raw?.branch ?? '').trim() || undefined,
          pan: String(raw?.pan ?? '').trim() || undefined,
          gstin: String(raw?.gstin ?? '').trim() || undefined,
          constitution: String(raw?.constitution ?? '').trim() || undefined,
          accountManagerId,
        },
      });

      updated += 1;
    }

    await this.audit.log({
      entityType: 'Client',
      entityId: tenantId,
      action: 'IMPORT_UPDATE',
      metadata: { updated, skipped },
    });

    return { updated, skipped };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
