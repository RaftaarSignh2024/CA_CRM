import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateInvoiceAdjustmentDto } from './dto/create-invoice-adjustment.dto';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { AdjustmentType, Prisma } from '@prisma/client';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async listCompanies() {
    const tenantId = this.requireTenant();
    return this.prisma.company.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: { code: 'asc' },
      select: { id: true, code: true, name: true },
    });
  }

  async listInvoices(input: {
    clientId?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();

    const where = {
      tenantId,
      deletedAt: null,
      ...(input.clientId ? { clientId: input.clientId } : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.invoice.count({ where }),
      this.prisma.invoice.findMany({
        where,
        orderBy: { invoiceDate: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          client: { select: { id: true, legalName: true } },
          company: { select: { id: true, name: true, code: true } },
          lines: true,
        },
      }),
    ]);

    return { total, items };
  }

  async getInvoice(id: string) {
    const tenantId = this.requireTenant();

    const row = await this.prisma.invoice.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        client: { select: { id: true, legalName: true } },
        company: { select: { id: true, name: true, code: true } },
        lines: true,
        allocations: {
          include: {
            receipt: {
              select: { id: true, receiptNo: true, receiptDate: true, amount: true },
            },
          },
        },
        adjustments: true,
      },
    });
    if (!row) throw new NotFoundException('Invoice not found');

    return row;
  }

  async createInvoice(dto: CreateInvoiceDto) {
    const tenantId = this.requireTenant();

    const [company, client] = await Promise.all([
      this.prisma.company.findFirst({
        where: { id: dto.companyId, tenantId, deletedAt: null },
      }),
      this.prisma.client.findFirst({
        where: { id: dto.clientId, tenantId, deletedAt: null },
      }),
    ]);
    if (!company) throw new BadRequestException('Invalid companyId');
    if (!client) throw new BadRequestException('Invalid clientId');

    if (!dto.lines || dto.lines.length === 0)
      throw new BadRequestException('At least one line is required');

    const invoice = await this.prisma.$transaction(async (tx) => {
      const row = await tx.invoice.create({
        data: {
          tenantId,
          companyId: dto.companyId,
          clientId: dto.clientId,
          financialYear: dto.financialYear,
          invoiceNo: dto.invoiceNo,
          invoiceDate: new Date(dto.invoiceDate),
          description: dto.description,
          status: 'ISSUED',
          lines: {
            create: dto.lines.map((l) => ({
              tenantId,
              label: l.label,
              amount: l.amount,
            })),
          },
        },
        include: { lines: true },
      });

      return row;
    });

    await this.audit.log({
      entityType: 'Invoice',
      entityId: invoice.id,
      action: 'CREATE',
      metadata: { invoiceNo: invoice.invoiceNo },
    });

    return invoice;
  }

  async listReceipts(input: {
    clientId?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();

    const where = {
      tenantId,
      ...(input.clientId ? { clientId: input.clientId } : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.receipt.count({ where }),
      this.prisma.receipt.findMany({
        where,
        orderBy: { receiptDate: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          client: { select: { id: true, legalName: true } },
          company: { select: { id: true, name: true, code: true } },
          allocations: {
            include: {
              invoice: { select: { id: true, invoiceNo: true, invoiceDate: true } },
            },
          },
        },
      }),
    ]);

    return { total, items };
  }

  async getReceipt(id: string) {
    const tenantId = this.requireTenant();

    const row = await this.prisma.receipt.findFirst({
      where: { id, tenantId },
      include: {
        client: { select: { id: true, legalName: true } },
        company: { select: { id: true, name: true, code: true } },
        allocations: {
          include: {
            invoice: {
              select: { id: true, invoiceNo: true, invoiceDate: true, status: true },
            },
          },
        },
      },
    });
    if (!row) throw new NotFoundException('Receipt not found');

    return row;
  }

  async createReceipt(dto: CreateReceiptDto) {
    const tenantId = this.requireTenant();

    const [company, client] = await Promise.all([
      this.prisma.company.findFirst({
        where: { id: dto.companyId, tenantId, deletedAt: null },
      }),
      this.prisma.client.findFirst({
        where: { id: dto.clientId, tenantId, deletedAt: null },
      }),
    ]);
    if (!company) throw new BadRequestException('Invalid companyId');
    if (!client) throw new BadRequestException('Invalid clientId');

    const receipt = await this.prisma.receipt.create({
      data: {
        tenantId,
        companyId: dto.companyId,
        clientId: dto.clientId,
        receiptNo: dto.receiptNo,
        receiptDate: new Date(dto.receiptDate),
        amount: dto.amount,
        note: dto.note,
      },
    });

    await this.audit.log({
      entityType: 'Receipt',
      entityId: receipt.id,
      action: 'CREATE',
    });

    return receipt;
  }

  async listAdjustments(input: {
    type?: AdjustmentType;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();

    const where = {
      tenantId,
      ...(input.type ? { type: input.type } : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.invoiceAdjustment.count({ where }),
      this.prisma.invoiceAdjustment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          invoice: {
            select: {
              id: true,
              invoiceNo: true,
              invoiceDate: true,
              client: { select: { id: true, legalName: true } },
              company: { select: { id: true, name: true, code: true } },
            },
          },
        },
      }),
    ]);

    return { total, items };
  }

  async createInvoiceAdjustment(invoiceId: string | null, dto: CreateInvoiceAdjustmentDto) {
    const tenantId = this.requireTenant();

    let companyId = dto.companyId;
    let clientId = dto.clientId;
    let targetInvoiceId = null;
    let invoiceNo = 'N/A';

    if (invoiceId && invoiceId !== 'standalone' && invoiceId !== '00000000-0000-0000-0000-000000000000') {
      const invoice = await this.prisma.invoice.findFirst({
        where: { id: invoiceId, tenantId, deletedAt: null },
        select: { id: true, invoiceNo: true, companyId: true, clientId: true },
      });
      if (!invoice) throw new BadRequestException('Invalid invoiceId');
      companyId = invoice.companyId;
      clientId = invoice.clientId;
      targetInvoiceId = invoice.id;
      invoiceNo = invoice.invoiceNo;
    }

    if (!companyId || !clientId) {
      throw new BadRequestException('companyId and clientId are required for standalone adjustments');
    }

    try {
      const row = await this.prisma.invoiceAdjustment.create({
        data: {
          tenantId,
          companyId,
          clientId,
          invoiceId: targetInvoiceId,
          type: dto.type,
          amount: dto.amount,
          note: dto.note,
        },
      });

      await this.audit.log({
        entityType: 'InvoiceAdjustment',
        entityId: row.id,
        action: 'CREATE',
        metadata: { invoiceNo, type: row.type },
      });

      return row;
    } catch (error: any) {
      console.error('[BillingService] createInvoiceAdjustment failed:', error);
      throw new BadRequestException(error.message || 'Failed to create adjustment');
    }
  }

  async allocateReceipt(
    receiptId: string,
    input: { allocations: { invoiceId: string; amount: string }[] },
  ) {
    const tenantId = this.requireTenant();

    const receipt = await this.prisma.receipt.findFirst({
      where: { id: receiptId, tenantId },
      include: { allocations: true },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');

    const allocatedAlready = receipt.allocations.reduce(
      (sum, a) => sum.add(new Prisma.Decimal(a.amount)),
      new Prisma.Decimal(0),
    );
    const remaining = new Prisma.Decimal(receipt.amount).sub(allocatedAlready);

    const requested = input.allocations.reduce(
      (sum, a) => sum.add(new Prisma.Decimal(a.amount)),
      new Prisma.Decimal(0),
    );
    if (requested.greaterThan(remaining))
      throw new BadRequestException(
        'Allocation exceeds receipt remaining amount',
      );

    const invoiceIds = Array.from(
      new Set(input.allocations.map((a) => a.invoiceId)),
    );
    const invoices = await this.prisma.invoice.findMany({
      where: { id: { in: invoiceIds }, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (invoices.length !== invoiceIds.length)
      throw new BadRequestException('One or more invoiceId is invalid');

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.receiptAllocation.createMany({
        data: input.allocations.map((a) => ({
          tenantId,
          receiptId,
          invoiceId: a.invoiceId,
          amount: a.amount,
        })),
      });

      return tx.receipt.findFirstOrThrow({
        where: { id: receiptId },
        include: { allocations: true },
      });
    });

    await this.audit.log({
      entityType: 'Receipt',
      entityId: receiptId,
      action: 'ALLOCATE',
      metadata: { count: input.allocations.length },
    });

    return result;
  }

  async outstanding(input: {
    clientId?: string;
    page: number;
    pageSize: number;
  }) {
    const tenantId = this.requireTenant();

    const whereClient = input.clientId
      ? Prisma.sql`AND i."clientId" = ${input.clientId}`
      : Prisma.empty;

    const rows = await this.prisma.$queryRaw<
      Array<{
        invoiceId: string;
        invoiceDate: Date;
        invoiceNo: string;
        clientId: string;
        clientName: string;
        billAmount: string;
        receiptAmount: string;
        tdsAmount: string;
        waiverAmount: string;
        creditAmount: string;
        debitAmount: string;
        balance: string;
      }>
    >(Prisma.sql`
      SELECT
        i."id" AS "invoiceId",
        i."invoiceDate" AS "invoiceDate",
        i."invoiceNo" AS "invoiceNo",
        c."id" AS "clientId",
        c."legalName" AS "clientName",
        COALESCE(SUM(il."amount"), 0)::text AS "billAmount",
        COALESCE(SUM(ra."amount"), 0)::text AS "receiptAmount",
        COALESCE(SUM(CASE WHEN ia."type" = 'TDS' THEN ia."amount" ELSE 0 END), 0)::text AS "tdsAmount",
        COALESCE(SUM(CASE WHEN ia."type" = 'WAIVER' THEN ia."amount" ELSE 0 END), 0)::text AS "waiverAmount",
        COALESCE(SUM(CASE WHEN ia."type" = 'CREDIT' THEN ia."amount" ELSE 0 END), 0)::text AS "creditAmount",
        COALESCE(SUM(CASE WHEN ia."type" = 'DEBIT' THEN ia."amount" ELSE 0 END), 0)::text AS "debitAmount",
        (
          COALESCE(SUM(il."amount"), 0)
          - COALESCE(SUM(ra."amount"), 0)
          - COALESCE(SUM(CASE WHEN ia."type" = 'TDS' THEN ia."amount" ELSE 0 END), 0)
          - COALESCE(SUM(CASE WHEN ia."type" = 'WAIVER' THEN ia."amount" ELSE 0 END), 0)
          - COALESCE(SUM(CASE WHEN ia."type" = 'CREDIT' THEN ia."amount" ELSE 0 END), 0)
          + COALESCE(SUM(CASE WHEN ia."type" = 'DEBIT' THEN ia."amount" ELSE 0 END), 0)
        )::text AS "balance"
      FROM "Invoice" i
      JOIN "Client" c ON c."id" = i."clientId"
      LEFT JOIN "InvoiceLine" il ON il."invoiceId" = i."id"
      LEFT JOIN "ReceiptAllocation" ra ON ra."invoiceId" = i."id"
      LEFT JOIN "InvoiceAdjustment" ia ON ia."invoiceId" = i."id"
      WHERE i."tenantId" = ${tenantId}
        AND i."deletedAt" IS NULL
        ${whereClient}
      GROUP BY i."id", c."id"
      ORDER BY i."invoiceDate" DESC
      OFFSET ${(input.page - 1) * input.pageSize}
      LIMIT ${input.pageSize}
    `);

    return { items: rows };
  }

  async listReminderLogs() {
    const tenantId = this.requireTenant();
    return this.prisma.auditEvent.findMany({
      where: {
        tenantId,
        entityType: 'Invoice',
        action: 'SEND_REMINDER',
      },
      orderBy: { createdAt: 'desc' },
      include: {
        actor: { select: { name: true } },
      },
    });
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}
