import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ExpenseStatus } from '@prisma/client';
import { AuditService } from '../../core/audit/audit.service';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';

function dateOnly(input: Date) {
  const d = new Date(input);
  d.setHours(0, 0, 0, 0);
  return d;
}

@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
    private readonly audit: AuditService,
  ) {}

  async listCategories() {
    const tenantId = this.requireTenant();
    return this.prisma.expenseCategory.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: { code: 'asc' },
    });
  }

  async createCategory(dto: CreateExpenseCategoryDto) {
    const tenantId = this.requireTenant();
    const code = dto.code.trim().toUpperCase();

    const row = await this.prisma.expenseCategory.create({
      data: {
        tenantId,
        code,
        name: dto.name.trim(),
        isActive: dto.isActive ?? true,
      },
    });

    await this.audit.log({
      entityType: 'ExpenseCategory',
      entityId: row.id,
      action: 'CREATE',
      metadata: { code: row.code },
    });

    return row;
  }

  async listMy(input: { from?: string; to?: string; status?: ExpenseStatus; page: number; pageSize: number }) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();

    const where: Record<string, unknown> = {
      tenantId,
      userId,
      deletedAt: null,
      ...(input.status ? { status: input.status } : {}),
    };

    if (input.from || input.to) {
      where.date = {
        ...(input.from ? { gte: dateOnly(new Date(input.from)) } : {}),
        ...(input.to ? { lte: dateOnly(new Date(input.to)) } : {}),
      };
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.expense.count({ where: where as never }),
      this.prisma.expense.findMany({
        where: where as never,
        orderBy: { date: 'desc' },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
        include: {
          category: { select: { id: true, code: true, name: true } },
          approver: { select: { id: true, name: true } },
        },
      }),
    ]);

    return { total, items };
  }

  async create(dto: CreateExpenseDto) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();

    const category = await this.prisma.expenseCategory.findFirst({
      where: { id: dto.categoryId, tenantId, deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!category) throw new BadRequestException('Invalid categoryId');

    const row = await this.prisma.expense.create({
      data: {
        tenantId,
        userId,
        date: dateOnly(new Date(dto.date)),
        categoryId: dto.categoryId,
        amount: dto.amount,
        description: dto.description,
        receiptUrl: dto.receiptUrl,
        status: ExpenseStatus.DRAFT,
      },
    });

    await this.audit.log({
      entityType: 'Expense',
      entityId: row.id,
      action: 'CREATE',
      metadata: { amount: row.amount.toString() },
    });

    return row;
  }

  async transition(id: string, status: ExpenseStatus) {
    const tenantId = this.requireTenant();
    const userId = this.requireUser();

    const row = await this.prisma.expense.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!row) throw new NotFoundException('Expense not found');

    const isOwner = row.userId === userId;
    const isAdmin = (this.ctx.get().permissions ?? []).includes('setup.admin');

    if (status === ExpenseStatus.SUBMITTED) {
      if (!isOwner) throw new BadRequestException('Only owner can submit');
      if (row.status !== ExpenseStatus.DRAFT) throw new BadRequestException('Only draft can be submitted');
    }

    const adminOnly: ExpenseStatus[] = [ExpenseStatus.APPROVED, ExpenseStatus.REJECTED, ExpenseStatus.PAID];
    if (adminOnly.includes(status)) {
      if (!isAdmin) throw new BadRequestException('Only admin can update this status');
    }

    const updated = await this.prisma.expense.update({
      where: { id: row.id },
      data: {
        status,
        ...(status === ExpenseStatus.APPROVED ? { approvedById: userId, approvedAt: new Date() } : {}),
        ...(status === ExpenseStatus.REJECTED ? { approvedById: userId, approvedAt: new Date() } : {}),
        ...(status === ExpenseStatus.PAID ? { paidAt: new Date() } : {}),
      },
    });

    await this.audit.log({
      entityType: 'Expense',
      entityId: updated.id,
      action: 'TRANSITION',
      metadata: { to: updated.status },
    });

    return updated;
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
