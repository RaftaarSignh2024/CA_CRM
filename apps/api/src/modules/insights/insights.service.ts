import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import { TenancyContextService } from '../../core/tenancy/tenancy-context.service';

function dateOnly(input: Date) {
  const d = new Date(input);
  d.setHours(0, 0, 0, 0);
  return d;
}

@Injectable()
export class InsightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: TenancyContextService,
  ) {}

  async taskInsights() {
    const tenantId = this.requireTenant();

    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        title: string;
        status: string;
        dueDate: Date | null;
        estimatedMin: number | null;
        feeAmount: string | null;
        clientId: string;
        clientName: string;
        assigneeId: string | null;
        assigneeName: string | null;
        reviewerId: string | null;
        reviewerName: string | null;
        minutesSpent: number;
      }>
    >(Prisma.sql`
      SELECT
        t."id" AS id,
        t."title" AS title,
        t."status" AS status,
        t."dueDate" AS "dueDate",
        t."estimatedMin" AS "estimatedMin",
        t."feeAmount"::text AS "feeAmount",
        c."id" AS "clientId",
        c."legalName" AS "clientName",
        t."assigneeId" AS "assigneeId",
        ua."name" AS "assigneeName",
        t."reviewerId" AS "reviewerId",
        ur."name" AS "reviewerName",
        COALESCE(SUM(tl."minutes"), 0)::int AS "minutesSpent"
      FROM "Task" t
      JOIN "Client" c ON c."id" = t."clientId"
      LEFT JOIN "User" ua ON ua."id" = t."assigneeId"
      LEFT JOIN "User" ur ON ur."id" = t."reviewerId"
      LEFT JOIN "TimeLog" tl ON tl."taskId" = t."id"
      WHERE t."tenantId" = ${tenantId}
        AND t."deletedAt" IS NULL
      GROUP BY t."id", c."id", ua."id", ur."id"
      ORDER BY t."updatedAt" DESC
    `);

    const now = new Date();

    const isOpen = (s: string) => !['CLOSED', 'COMPLETED'].includes(s);
    const hasFees = (fee: string | null) => !!fee && Number(fee) > 0;
    const hasNoFees = (fee: string | null) => !fee || Number(fee) <= 0;

    const overtimeRunning = rows.filter(
      (t) => isOpen(t.status) && (t.estimatedMin ?? 0) > 0 && t.minutesSpent > (t.estimatedMin ?? 0),
    );

    const overbudget = rows.filter(
      (t) => isOpen(t.status) && (t.estimatedMin ?? 0) > 0 && t.minutesSpent > (t.estimatedMin ?? 0) * 1.2,
    );

    const unbilledFinished = rows.filter(
      (t) => ['COMPLETED', 'CLOSED'].includes(t.status) && hasNoFees(t.feeAmount),
    );

    const closedOverHours = rows.filter(
      (t) => ['COMPLETED', 'CLOSED'].includes(t.status) && (t.estimatedMin ?? 0) > 0 && t.minutesSpent > (t.estimatedMin ?? 0),
    );

    const baseDenom = Math.max(1, rows.filter((t) => isOpen(t.status)).length);
    const pct = (n: number) => Math.round((n / baseDenom) * 100);

    return {
      cards: [
        {
          key: 'overtime_running',
          label: 'Out of Task(s) are running over extra time than assigned hours',
          percent: pct(overtimeRunning.length),
          count: overtimeRunning.length,
        },
        {
          key: 'overbudget',
          label: 'Out of Task(s) are running overbudget',
          percent: pct(overbudget.length),
          count: overbudget.length,
        },
        {
          key: 'unbilled_finished',
          label: 'Task(s) worth ₹0 are UNBILLED despite of work finished',
          percent: pct(unbilledFinished.length),
          count: unbilledFinished.length,
        },
        {
          key: 'closed_over_hours',
          label: 'Closed task(s) took more time than assigned hours',
          percent: pct(closedOverHours.length),
          count: closedOverHours.length,
        },
      ],
      tables: {
        closedOverHours: closedOverHours.slice(0, 200).map((t) => ({
          id: t.id,
          customer: t.clientName,
          resource: t.assigneeName ?? '—',
          reviewer: t.reviewerName ?? '—',
          dueDate: t.dueDate,
          hrsAssigned: Math.round(((t.estimatedMin ?? 0) / 60) * 100) / 100,
          hrsSpent: Math.round((t.minutesSpent / 60) * 100) / 100,
          deficiency: Math.round(((t.minutesSpent - (t.estimatedMin ?? 0)) / 60) * 100) / 100,
          taskProgress: t.status,
          feesAgreed: t.feeAmount ?? '0',
          amountBilled: hasFees(t.feeAmount) ? t.feeAmount : '0',
        })),
      },
      generatedAt: now.toISOString(),
    };
  }

  async productiveHours(input: { from: Date; to: Date }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        u."name" AS "name",
        SUM(CASE WHEN d."type" = 'BILLABLE' THEN d."minutes" ELSE 0 END)::int AS productive,
        SUM(CASE WHEN d."type" != 'BILLABLE' AND d."type" != 'BREAK' THEN d."minutes" ELSE 0 END)::int AS nonProductive,
        SUM(COALESCE(d."minutes", 0))::int AS total,
        CASE 
          WHEN SUM(COALESCE(d."minutes", 0)) > 0 
          THEN ROUND((SUM(CASE WHEN d."type" = 'BILLABLE' THEN d."minutes" ELSE 0 END)::float / SUM(COALESCE(d."minutes", 0))::float) * 100)
          ELSE 0 
        END AS efficiency
      FROM "User" u
      LEFT JOIN "DaySheetEntry" d ON d."userId" = u."id" 
        AND d."tenantId" = ${tenantId}
        AND d."date" >= ${input.from}
        AND d."date" <= ${input.to}
        AND d."deletedAt" IS NULL
      WHERE u."tenantId" = ${tenantId}
        AND u."deletedAt" IS NULL
      GROUP BY u."id", u."name"
      ORDER BY u."name" ASC
    `)

    return rows
  }

  async employeePerformance(input: { from: Date; to: Date }) {
    const tenantId = this.requireTenant();
    return await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        u.name,
        COUNT(t.id)::int as "completedTasks",
        AVG(EXTRACT(EPOCH FROM (t."updatedAt" - t."createdAt"))/3600)::float as "avgCompletionHours"
      FROM "User" u
      LEFT JOIN "Task" t ON t."assigneeId" = u.id 
        AND t.status = 'COMPLETED'
        AND t."updatedAt" >= ${input.from}
        AND t."updatedAt" <= ${input.to}
      WHERE u."tenantId" = ${tenantId}
      GROUP BY u.id, u.name
    `);
  }

  async daysheetVsAttendance(input: { date: Date }) {
    const tenantId = this.requireTenant()
    const { date } = input
    const startOfDay = new Date(date)
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(date)
    endOfDay.setHours(23, 59, 59, 999)

    const users = await this.prisma.user.findMany({
      where: { tenantId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    })

    const attendances = await this.prisma.attendanceDay.findMany({
      where: {
        tenantId,
        date: { gte: startOfDay, lte: endOfDay },
      },
    })

    const daysheets = await this.prisma.daySheetEntry.findMany({
      where: {
        tenantId,
        date: { gte: startOfDay, lte: endOfDay },
        deletedAt: null,
      },
    })

    return users.map((u) => {
      const att = attendances.find((a) => a.userId === u.id)
      const dsMinutes = daysheets
        .filter((d) => d.userId === u.id)
        .reduce((sum, d) => sum + (d.minutes || 0), 0)

      let attMinutes = 0
      if (att?.checkInAt && att?.checkOutAt) {
        attMinutes = Math.floor((att.checkOutAt.getTime() - att.checkInAt.getTime()) / 60000)
      }

      return {
        name: u.name,
        status: att?.status || 'ABSENT',
        checkIn: att?.checkInAt,
        checkOut: att?.checkOutAt,
        attendanceMinutes: attMinutes,
        daysheetMinutes: dsMinutes,
        difference: attMinutes - dsMinutes,
      }
    })
  }

  async attendanceSummary(input: { month: number; year: number }) {
    const tenantId = this.requireTenant()
    const { month, year } = input
    const startOfMonth = new Date(year, month - 1, 1)
    const endOfMonth = new Date(year, month, 0)
    const totalDays = endOfMonth.getDate()

    const users = await this.prisma.user.findMany({
      where: { tenantId, deletedAt: null },
      include: {
        reportingTo: true,
        roles: { include: { role: true } },
      },
      orderBy: { name: 'asc' },
    })

    const attendances = await this.prisma.attendanceDay.findMany({
      where: {
        tenantId,
        date: { gte: startOfMonth, lte: endOfMonth },
      },
    })

    // Calculate non-working days (Sundays)
    let nonWorkingDays = 0
    for (let d = 1; d <= totalDays; d++) {
      const date = new Date(year, month - 1, d)
      if (date.getDay() === 0) nonWorkingDays++
    }

    return users.map((u) => {
      const userAtt = attendances.filter((a) => a.userId === u.id)
      const presentDays = userAtt.filter((a) => a.status === 'PRESENT').length
      const leaveDays = userAtt.filter((a) => a.status === 'LEAVE').length
      // Basic logic: assume 50% paid leaves for demonstration if no isPaid flag
      const paidLeaves = Math.ceil(leaveDays * 0.7)
      const unpaidLeaves = leaveDays - paidLeaves
      const absentDays = totalDays - nonWorkingDays - presentDays - leaveDays

      return {
        name: u.name,
        code: u.employeeCode || '-',
        designation: (u as any).roles?.[0]?.role?.name || '-',
        reportingTo: u.reportingTo?.name || '-',
        totalDays,
        nonWorkingDays,
        presentDays,
        absentDays: Math.max(0, absentDays),
        paidLeaves,
        unpaidLeaves,
        payableDays: presentDays + nonWorkingDays + paidLeaves,
      }
    })
  }

  async customerReport(input: { accountManagerId?: string; status?: string; groupId?: string }) {
    const tenantId = this.requireTenant()

    const clients = await this.prisma.client.findMany({
      where: {
        tenantId,
        accountManagerId: input.accountManagerId || undefined,
        status: input.status || undefined,
        groupId: input.groupId || undefined,
        deletedAt: null,
      },
      include: {
        accountManager: true,
        group: true,
      },
      orderBy: { legalName: 'asc' },
    })

    return clients.map((c) => ({
      id: c.id,
      customerUid: c.id.split('-')[0].toUpperCase(),
      code: c.customerCode || '-',
      name: c.legalName,
      companyName: c.tradeName || '-',
      mobile: c.contactNo || '-',
      contactNumber: c.additionalContactNo || '-',
      accountManager: c.accountManager?.name || '-',
      email: c.secondaryEmail || '-',
      address: c.address || '-',
    }))
  }

  async customerAccountSummary(input: {
    companyId?: string
    accountManagerId?: string
    clientId?: string
    groupId?: string
    from: Date
    to: Date
  }) {
    const tenantId = this.requireTenant()

    // Aggregating complex financial metrics per customer
    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      WITH task_stats AS (
        SELECT 
          t."clientId",
          COUNT(t.id)::int as total_tasks,
          SUM(COALESCE(t."feeAmount", 0))::float as agreed_fees
        FROM "Task" t
        WHERE t."tenantId" = ${tenantId}
          AND t."createdAt" >= ${input.from}
          AND t."createdAt" <= ${input.to}
          AND t."deletedAt" IS NULL
        GROUP BY t."clientId"
      ),
      billing_stats AS (
        SELECT 
          i."clientId",
          SUM(COALESCE(il.amount, 0))::float as billing
        FROM "Invoice" i
        JOIN "InvoiceLine" il ON il."invoiceId" = i.id
        WHERE i."tenantId" = ${tenantId}
          AND i."createdAt" >= ${input.from}
          AND i."createdAt" <= ${input.to}
          AND i."deletedAt" IS NULL
        GROUP BY i."clientId"
      ),
      receipt_stats AS (
        SELECT 
          r."clientId",
          SUM(COALESCE(r.amount, 0))::float as received
        FROM "Receipt" r
        WHERE r."tenantId" = ${tenantId}
          AND r."createdAt" >= ${input.from}
          AND r."createdAt" <= ${input.to}
        GROUP BY r."clientId"
      ),
      adjustment_stats AS (
        SELECT 
          i."clientId",
          SUM(CASE WHEN ia.type = 'TDS' THEN ia.amount ELSE 0 END)::float as tds,
          SUM(CASE WHEN ia.type = 'WAIVER' THEN ia.amount ELSE 0 END)::float as waiver
        FROM "Invoice" i
        JOIN "InvoiceAdjustment" ia ON ia."invoiceId" = i.id
        WHERE i."tenantId" = ${tenantId}
          AND i."createdAt" >= ${input.from}
          AND i."createdAt" <= ${input.to}
          AND i."deletedAt" IS NULL
        GROUP BY i."clientId"
      )
      SELECT 
        c.id,
        c."legalName" as "name",
        COALESCE(ts.total_tasks, 0) as "totalTasks",
        COALESCE(ts.agreed_fees, 0) as "agreedFees",
        0 as "cost", -- Placeholder for cost calculation
        COALESCE(bs.billing, 0) as "billing",
        COALESCE(rs.received, 0) as "received",
        COALESCE(ads.tds, 0) as "tds",
        COALESCE(ads.waiver, 0) as "waiver",
        (COALESCE(bs.billing, 0) - COALESCE(rs.received, 0) - COALESCE(ads.tds, 0) - COALESCE(ads.waiver, 0)) as "outstanding"
      FROM "Client" c
      LEFT JOIN task_stats ts ON ts."clientId" = c.id
      LEFT JOIN billing_stats bs ON bs."clientId" = c.id
      LEFT JOIN receipt_stats rs ON rs."clientId" = c.id
      LEFT JOIN adjustment_stats ads ON ads."clientId" = c.id
      WHERE c."tenantId" = ${tenantId}
        AND c."deletedAt" IS NULL
        AND (${input.clientId} IS NULL OR c.id = ${input.clientId})
        AND (${input.groupId} IS NULL OR c."groupId" = ${input.groupId})
        AND (${input.accountManagerId} IS NULL OR c."accountManagerId" = ${input.accountManagerId})
      ORDER BY c."legalName" ASC
    `)

    return rows
  }

  async outstandingPaymentReport(input: { accountManagerId?: string; groupId?: string }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      WITH billing_stats AS (
        SELECT 
          i."clientId",
          SUM(COALESCE(il.amount, 0))::float as billing
        FROM "Invoice" i
        JOIN "InvoiceLine" il ON il."invoiceId" = i.id
        WHERE i."tenantId" = ${tenantId}
          AND i."deletedAt" IS NULL
        GROUP BY i."clientId"
      ),
      receipt_stats AS (
        SELECT 
          r."clientId",
          SUM(COALESCE(r.amount, 0))::float as received
        FROM "Receipt" r
        WHERE r."tenantId" = ${tenantId}
        GROUP BY r."clientId"
      ),
      adjustment_stats AS (
        SELECT 
          i."clientId",
          SUM(CASE WHEN ia.type = 'TDS' THEN ia.amount ELSE 0 END)::float as tds,
          SUM(CASE WHEN ia.type = 'WAIVER' THEN ia.amount ELSE 0 END)::float as waiver
        FROM "Invoice" i
        JOIN "InvoiceAdjustment" ia ON ia."invoiceId" = i.id
        WHERE i."tenantId" = ${tenantId}
          AND i."deletedAt" IS NULL
        GROUP BY i."clientId"
      )
      SELECT 
        c.id,
        c."legalName" as "name",
        COALESCE(bs.billing, 0) as "billing",
        COALESCE(rs.received, 0) as "received",
        COALESCE(ads.tds, 0) as "tds",
        COALESCE(ads.waiver, 0) as "waiver",
        (COALESCE(bs.billing, 0) - COALESCE(rs.received, 0) - COALESCE(ads.tds, 0) - COALESCE(ads.waiver, 0)) as "outstanding"
      FROM "Client" c
      LEFT JOIN billing_stats bs ON bs."clientId" = c.id
      LEFT JOIN receipt_stats rs ON rs."clientId" = c.id
      LEFT JOIN adjustment_stats ads ON ads."clientId" = c.id
      WHERE c."tenantId" = ${tenantId}
        AND c."deletedAt" IS NULL
        AND (${input.groupId} IS NULL OR c."groupId" = ${input.groupId})
        AND (${input.accountManagerId} IS NULL OR c."accountManagerId" = ${input.accountManagerId})
      ORDER BY "outstanding" DESC
    `)

    return rows
  }

  async customerServiceReport(input: { groupId?: string }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT 
        c."legalName" as "customer",
        tc.name as "service",
        u.name as "assignedMember",
        COALESCE(t."feeAmount", 0)::float as "fees"
      FROM "Task" t
      JOIN "Client" c ON c.id = t."clientId"
      JOIN "TaskCategory" tc ON tc.id = t."categoryId"
      LEFT JOIN "User" u ON u.id = t."assigneeId"
      WHERE t."tenantId" = ${tenantId}
        AND t."deletedAt" IS NULL
        AND (${input.groupId} IS NULL OR c."groupId" = ${input.groupId})
      ORDER BY c."legalName" ASC, tc.name ASC
    `)

    return rows
  }

  async invoiceSummaryReport(input: { clientId?: string; from: Date; to: Date }) {
    const tenantId = this.requireTenant()

    const invoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        clientId: input.clientId || undefined,
        createdAt: { gte: input.from, lte: input.to },
        deletedAt: null,
      },
      include: {
        client: true,
        lines: true,
        adjustments: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return invoices.map((inv) => {
      const totalAmt = inv.lines.reduce((sum, l) => sum + Number(l.amount), 0)
      const gstAmt = 0 // Fields not in current schema
      const igstAmt = 0 // Fields not in current schema

      const tds = inv.adjustments.filter((a) => a.type === 'TDS').reduce((sum, a) => sum + Number(a.amount), 0)
      const waiver = inv.adjustments.filter((a) => a.type === 'WAIVER').reduce((sum, a) => sum + Number(a.amount), 0)

      return {
        invoiceNo: inv.invoiceNo,
        invoiceDate: inv.invoiceDate,
        year: inv.invoiceDate.getFullYear(),
        customerName: inv.client.legalName,
        creditAmt: 0,
        debitAmt: 0,
        invoiceAmt: totalAmt + gstAmt + igstAmt,
        receivedAmt: 0,
        gstAmt,
        igstAmt,
        tds,
        waiver,
      }
    })
  }

  async invoiceDetailedReport(input: { clientId?: string; from: Date; to: Date }) {
    const tenantId = this.requireTenant()

    const invoices = await this.prisma.invoice.findMany({
      where: {
        tenantId,
        clientId: input.clientId || undefined,
        createdAt: { gte: input.from, lte: input.to },
        deletedAt: null,
      },
      include: {
        client: true,
        lines: true,
        adjustments: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    const result: any[] = []
    invoices.forEach((inv: any) => {
      inv.lines.forEach((line: any) => {
        const taxAmt = 0
        result.push({
          invoiceNo: inv.invoiceNo,
          invoiceDate: inv.invoiceDate,
          year: inv.invoiceDate.getFullYear(),
          customerName: inv.client.legalName,
          invoiceDescription: line.label || 'N/A',
          creditAmt: 0,
          debitAmt: 0,
          invoiceAmt: Number(line.amount) + taxAmt,
          receivedAmt: 0,
          gstAmt: taxAmt,
        })
      })
    })

    return result
  }

  async receiptReport(input: { clientId?: string; companyId?: string; from: Date; to: Date }) {
    const tenantId = this.requireTenant()

    const receipts = await this.prisma.receipt.findMany({
      where: {
        tenantId,
        clientId: input.clientId || undefined,
        companyId: input.companyId || undefined,
        createdAt: { gte: input.from, lte: input.to },
      },
      include: {
        client: true,
        allocations: {
          include: {
            invoice: {
              include: {
                lines: true,
                adjustments: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return receipts.map((r: any) => {
      const allocation = r.allocations?.[0]
      const inv = allocation?.invoice
      const billAmt = inv ? inv.lines.reduce((sum: number, l: any) => sum + Number(l.amount), 0) : 0
      const tds = inv ? inv.adjustments.filter((a: any) => a.type === 'TDS').reduce((sum: number, a: any) => sum + Number(a.amount), 0) : 0
      const waiver = inv ? inv.adjustments.filter((a: any) => a.type === 'WAIVER').reduce((sum: number, a: any) => sum + Number(a.amount), 0) : 0

      return {
        billNo: inv?.invoiceNo || 'N/A',
        invoiceDate: inv?.invoiceDate || r.receiptDate,
        customerName: r.client.legalName,
        creditAmt: 0,
        debitAmt: 0,
        billAmt,
        receivedAmt: Number(r.amount),
        tds,
        waivedOff: waiver,
        receiptDate: r.receiptDate,
        mode: (r as any).method || 'N/A',
        insNo: (r as any).referenceNo || 'N/A',
      }
    })
  }

  async monthlyCostReport(input: { month: number; year: number }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      WITH user_stats AS (
        SELECT 
          u.id as "userId",
          u.name as "teamMember",
          rm.name as "reportingManager",
          COALESCE(u."ctcPerHour", 0) as "rate",
          COALESCE(SUM(CASE WHEN ds.billable = true THEN ds.minutes ELSE 0 END), 0) as "billable",
          COALESCE(SUM(CASE WHEN ds.type = 'ADHOC' THEN ds.minutes ELSE 0 END), 0) as "adhoc",
          COALESCE(SUM(CASE WHEN ds.billable = false AND ds.type != 'ADHOC' THEN ds.minutes ELSE 0 END), 0) as "nonBillable"
        FROM "User" u
        LEFT JOIN "User" rm ON rm.id = u."reportingToId"
        LEFT JOIN "DaySheetEntry" ds ON ds."userId" = u.id 
          AND EXTRACT(MONTH FROM ds.date) = ${input.month}
          AND EXTRACT(YEAR FROM ds.date) = ${input.year}
          AND ds."deletedAt" IS NULL
        WHERE u."tenantId" = ${tenantId}
          AND u."deletedAt" IS NULL
        GROUP BY u.id, u.name, rm.name, u."ctcPerHour"
      )
      SELECT 
        "userId",
        "teamMember",
        "reportingManager",
        "billable",
        "adhoc",
        "nonBillable",
        ("billable" + "adhoc" + "nonBillable") as "total",
        (("billable" + "adhoc" + "nonBillable") / 60.0 * "rate") as "cost"
      FROM user_stats
      ORDER BY "teamMember" ASC
    `)

    return rows
  }
  async customerCostAnalysis(input: { from: Date; to: Date; groupId?: string; accountManagerId?: string }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      WITH staff_stats AS (
        SELECT 
          c.id as "clientId",
          c."legalName" as "customerName",
          COALESCE(SUM(ds.minutes), 0)::float as "totalMinutes",
          COALESCE(SUM(ds.minutes / 60.0 * u."ctcPerHour"), 0)::float as "staffCost"
        FROM "Client" c
        LEFT JOIN "DaySheetEntry" ds ON ds."clientId" = c.id 
          AND ds.date >= ${input.from} 
          AND ds.date <= ${input.to}
          AND ds."deletedAt" IS NULL
        LEFT JOIN "User" u ON u.id = ds."userId"
        WHERE c."tenantId" = ${tenantId}
          AND (${input.groupId}::text IS NULL OR c."groupId" = ${input.groupId})
          AND (${input.accountManagerId}::text IS NULL OR c."accountManagerId" = ${input.accountManagerId})
          AND c."deletedAt" IS NULL
        GROUP BY c.id, c."legalName"
      ),
      billing_stats AS (
        SELECT 
          i."clientId",
          SUM(il.amount + COALESCE(il.cgst, 0) + COALESCE(il.sgst, 0) + COALESCE(il.igst, 0))::float as billing
        FROM "Invoice" i
        JOIN "InvoiceLine" il ON il."invoiceId" = i.id
        WHERE i."tenantId" = ${tenantId}
          AND i.createdAt >= ${input.from}
          AND i.createdAt <= ${input.to}
          AND i."deletedAt" IS NULL
        GROUP BY i."clientId"
      )
      SELECT 
        s.*,
        COALESCE(b.billing, 0) as "billing",
        (COALESCE(b.billing, 0) - s."staffCost") as "profit"
      FROM staff_stats s
      LEFT JOIN billing_stats b ON b."clientId" = s."clientId"
      ORDER BY s."staffCost" DESC
    `)

    return rows
  }


  async userCostAnalysis(input: { from: Date; to: Date }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      WITH user_stats AS (
        SELECT 
          u.id as "userId",
          u.name as "teamMember",
          rm.name as "reportingManager",
          COALESCE(u."ctcPerHour", 0)::float as "rate",
          COALESCE(SUM(ds.minutes), 0)::float as "totalMinutes"
        FROM "User" u
        LEFT JOIN "User" rm ON rm.id = u."reportingToId"
        LEFT JOIN "DaySheetEntry" ds ON ds."userId" = u.id 
          AND ds.date >= ${input.from} 
          AND ds.date <= ${input.to}
          AND ds."deletedAt" IS NULL
        WHERE u."tenantId" = ${tenantId}
          AND u."deletedAt" IS NULL
        GROUP BY u.id, u.name, rm.name, u."ctcPerHour"
      ),
      revenue_stats AS (
        SELECT 
          t."assigneeId",
          SUM(COALESCE(t."feeAmount", 0))::float as revenue
        FROM "Task" t
        WHERE t."tenantId" = ${tenantId}
          AND t."status" = 'CLOSED'
          AND t."updatedAt" >= ${input.from}
          AND t."updatedAt" <= ${input.to}
          AND t."deletedAt" IS NULL
        GROUP BY t."assigneeId"
      )
      SELECT 
        "userId",
        "teamMember",
        "reportingManager",
        "totalMinutes",
        ("totalMinutes" / 60.0 * "rate") as "staffCost",
        COALESCE(r.revenue, 0) as "revenue",
        (COALESCE(r.revenue, 0) - ("totalMinutes" / 60.0 * "rate")) as "profit"
      FROM user_stats s
      LEFT JOIN revenue_stats r ON r."assigneeId" = s."userId"
      ORDER BY "staffCost" DESC
    `)

    return rows
  }

  async employeePerformanceDetailed(input: { from: Date; to: Date }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      WITH user_stats AS (
        SELECT 
          u.id as "userId",
          u.name as "resourceName",
          rm.name as "managerName",
          COALESCE(SUM(ds.minutes), 0)::float as "totalMinutes",
          COALESCE(SUM(CASE WHEN ds.billable = true THEN ds.minutes ELSE 0 END), 0)::float as "billableMinutes"
        FROM "User" u
        LEFT JOIN "User" rm ON rm.id = u."reportingToId"
        LEFT JOIN "DaySheetEntry" ds ON ds."userId" = u.id 
          AND ds.date >= ${input.from} 
          AND ds.date <= ${input.to}
          AND ds."deletedAt" IS NULL
        WHERE u."tenantId" = ${tenantId}
          AND u."deletedAt" IS NULL
        GROUP BY u.id, u.name, rm.name
      ),
      leave_stats AS (
        SELECT 
          lr."userId",
          COUNT(*)::int as "leaves"
        FROM "LeaveRequest" lr
        WHERE lr."tenantId" = ${tenantId}
          AND lr.status = 'APPROVED'
          AND lr."startDate" <= ${input.to}
          AND lr."endDate" >= ${input.from}
        GROUP BY lr."userId"
      ),
      overdue_stats AS (
        SELECT 
          t."assigneeId",
          COUNT(*)::int as "overdues"
        FROM "Task" t
        WHERE t."tenantId" = ${tenantId}
          AND t."status" NOT IN ('CLOSED', 'COMPLETED')
          AND t."dueDate" < NOW()
          AND t."deletedAt" IS NULL
        GROUP BY t."assigneeId"
      )
      SELECT 
        u.*,
        COALESCE(l.leaves, 0) as "leaves",
        COALESCE(o.overdues, 0) as "overdues",
        (u."totalMinutes" / 60.0) as "avgWorkingHours",
        (u."billableMinutes" / 60.0) as "billableHours"
      FROM user_stats u
      LEFT JOIN leave_stats l ON l."userId" = u."userId"
      LEFT JOIN overdue_stats o ON o."assigneeId" = u."userId"
      ORDER BY "billableHours" DESC
    `)

    return rows.map(r => ({
      ...r,
      totalPoints: Math.round((Number(r.billableHours) * 10) - (Number(r.overdues) * 5) - (Number(r.leaves) * 2))
    }))
  }

  async resourceUtilization(input: { year: number }) {
    const tenantId = this.requireTenant()
    const start = new Date(input.year, 3, 1) // April
    const end = new Date(input.year + 1, 2, 31, 23, 59, 59) // March next year

    const users = await this.prisma.user.findMany({
      where: { tenantId, deletedAt: null },
      include: { 
        reportingTo: { select: { name: true } },
        assignedTasks: { where: { status: { notIn: ['CLOSED', 'COMPLETED'] } } }
      },
      orderBy: { name: 'asc' }
    })

    const stats = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT 
        ds."userId",
        EXTRACT(MONTH FROM ds.date)::int as "month",
        EXTRACT(YEAR FROM ds.date)::int as "year",
        SUM(ds.minutes)::int as "workedMinutes",
        COUNT(DISTINCT ds."taskId")::int as "tasksWorked"
      FROM "DaySheetEntry" ds
      WHERE ds."tenantId" = ${tenantId}
        AND ds.date >= ${start}
        AND ds.date <= ${end}
        AND ds."deletedAt" IS NULL
      GROUP BY ds."userId", EXTRACT(MONTH FROM ds.date), EXTRACT(YEAR FROM ds.date)
    `)

    const leaves = await this.prisma.leaveRequest.findMany({
      where: { 
        tenantId, 
        status: 'APPROVED', 
        startDate: { gte: start }, 
        endDate: { lte: end } 
      }
    })

    // Build months array: Apr to Mar
    const months: { m: number, y: number, label: string }[] = []
    for (let i = 0; i < 12; i++) {
      const d = new Date(input.year, 3 + i, 1)
      months.push({ 
        m: d.getMonth() + 1, 
        y: d.getFullYear(), 
        label: d.toLocaleString('default', { month: 'short' }).toUpperCase() + ' ' + d.getFullYear()
      })
    }

    return users.map(u => {
      const userStats = months.map(m => {
        const s = stats.find(x => x.userId === u.id && x.month === m.m && x.year === m.y)
        const lCount = leaves.filter(l => l.userId === u.id && l.startDate.getMonth() + 1 === m.m).length
        
        // available hours (simplistic: 22 days * 8 hrs)
        const available = 176
        const worked = (s?.workedMinutes || 0) / 60.0
        
        return {
          month: m.label,
          available,
          worked,
          variance: available - worked,
          tasks: s?.tasksWorked || 0,
          leaves: lCount
        }
      })

      return {
        resourceName: u.name,
        designation: u.designation,
        manager: u.reportingTo?.name || '-',
        tasksInHand: u.assignedTasks.length,
        months: userStats
      }
    })
  }

  async loginReport() {
    const tenantId = this.requireTenant()
    
    const sessions = await this.prisma.session.findMany({
      where: { tenantId },
      include: { user: { select: { name: true, designation: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200
    })

    return sessions.map(s => ({
      id: s.id,
      resource: s.user.name,
      designation: s.user.designation,
      loginAt: s.createdAt,
      logoutAt: s.revokedAt,
      ip: s.ipAddress
    }))
  }

  async employeeMasterReport(input: { search?: string; role?: string }) {
    const tenantId = this.requireTenant()
    
    const users = await this.prisma.user.findMany({
      where: { 
        tenantId, 
        deletedAt: null,
        AND: [
          input.search ? { name: { contains: input.search, mode: 'insensitive' } } : {},
          input.role && input.role !== 'ALL' ? { roles: { some: { role: { name: input.role } } } } : {}
        ]
      },
      include: { 
        reportingTo: { select: { name: true } },
        assignedTasks: { where: { status: { notIn: ['CLOSED', 'COMPLETED'] } } }
      },
      orderBy: { name: 'asc' }
    })

    return users.map((u: any) => ({
      id: u.id,
      name: u.name,
      designation: u.designation,
      email: u.email,
      phone: u.phone,
      managerName: u.reportingTo?.name || 'Top Level / Partner',
      activeTasks: u.assignedTasks?.length || 0,
      joiningDate: u.createdAt
    }))
  }

  async orgStructure() {
    const tenantId = this.requireTenant()
    
    const [allUsers, tasksByAssignee, onLeaveUserIds] = await Promise.all([
      this.prisma.user.findMany({
        where: { tenantId, deletedAt: null },
        select: { id: true, name: true, designation: true, reportingToId: true, status: true }
      }),
      this.prisma.task.groupBy({
        by: ['assigneeId'],
        where: { tenantId, deletedAt: null, status: { notIn: ['CLOSED', 'COMPLETED'] }, assigneeId: { not: null } },
        _count: { _all: true },
      }),
      this.usersOnLeaveToday()
    ])

    const activeUsers = allUsers.filter(u => u.status === 'ACTIVE')
    const disabledUsers = allUsers.filter(u => u.status === 'DISABLED')
    const withTasks = new Set(tasksByAssignee.map(g => g.assigneeId).filter(Boolean) as string[])
    const noTaskCount = activeUsers.filter(u => !withTasks.has(u.id)).length

    const buildTree = (managerId: string | null): any[] => {
      return allUsers
        .filter(u => u.reportingToId === managerId && u.status === 'ACTIVE')
        .map(u => ({
          label: u.name,
          expanded: true,
          data: { name: u.name, designation: u.designation || 'Staff' },
          children: buildTree(u.id)
        }))
    }

    return {
      stats: {
        activeUsers: activeUsers.length,
        noTaskCount,
        onLeave: onLeaveUserIds.length,
        disabled: disabledUsers.length
      },
      tree: buildTree(null)
    }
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

  async attendanceRegister(input: { month: number; year: number }) {
    const tenantId = this.requireTenant()
    const { month, year } = input

    const startDate = new Date(year, month - 1, 1)
    const endDate = new Date(year, month, 0, 23, 59, 59)

    const attendances = await this.prisma.attendanceDay.findMany({
      where: {
        tenantId,
        date: { gte: startDate, lte: endDate },
      },
      include: { user: { select: { id: true, name: true } } },
    })

    const users = await this.prisma.user.findMany({
      where: { tenantId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    })

    const userMap = new Map<string, any>()
    for (const u of users) {
      const row: any = { name: u.name }
      for (let i = 1; i <= 31; i++) row[`d${i}`] = ''
      userMap.set(u.id, row)
    }

    for (const att of attendances) {
      const row = userMap.get(att.userId)
      if (row) {
        const day = att.date.getDate()
        // Map status to code: P, A, L, H, W
        const codeMap: any = {
          PRESENT: 'P',
          ABSENT: 'A',
          LEAVE: 'L',
          HOLIDAY: 'H',
          WEEK_OFF: 'W',
        }
        row[`d${day}`] = codeMap[att.status] || ''
      }
    }

    return Array.from(userMap.values())
  }

  async daysheetReport(input: { from: Date; to: Date }) {
    const tenantId = this.requireTenant()

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        u."name" AS "name",
        SUM(CASE WHEN d."type" = 'BILLABLE' THEN d."minutes" ELSE 0 END)::int AS billable,
        SUM(CASE WHEN d."type" = 'NON_BILLABLE' THEN d."minutes" ELSE 0 END)::int AS nonBillable,
        SUM(CASE WHEN d."type" = 'ADHOC' THEN d."minutes" ELSE 0 END)::int AS adhoc,
        SUM(COALESCE(d."minutes", 0))::int AS total,
        0::int AS pending,
        0::int AS approved,
        0::int AS rejected,
        SUM(CASE WHEN d."type" = 'BILLABLE' THEN d."minutes" ELSE 0 END)::int AS productive
      FROM "User" u
      LEFT JOIN "DaySheetEntry" d ON d."userId" = u."id" 
        AND d."tenantId" = ${tenantId}
        AND d."date" >= ${input.from}
        AND d."date" <= ${input.to}
        AND d."deletedAt" IS NULL
      WHERE u."tenantId" = ${tenantId}
        AND u."deletedAt" IS NULL
      GROUP BY u."id", u."name"
      ORDER BY u."name" ASC
    `)

    return rows
  }

  async daysheetSummary(input: { from: Date; to: Date; clientId?: string; priority?: string }) {
    const tenantId = this.requireTenant();

    const entries = await this.prisma.daySheetEntry.findMany({
      where: {
        tenantId,
        date: { gte: input.from, lte: input.to },
        clientId: input.clientId || undefined,
        task: input.priority && input.priority !== 'All' ? { priority: input.priority as any } : undefined,
        deletedAt: null,
      },
      include: {
        user: true,
        client: true,
        task: true,
      },
      orderBy: { date: 'desc' },
    });

    return entries.map((e) => ({
      id: e.id,
      date: e.date,
      resourceName: e.user.name,
      type: e.type,
      taskTitle: e.task?.title ?? '—',
      customer: e.client?.legalName ?? '—',
      minutes: e.minutes ?? 0,
      priority: e.task?.priority ?? '—',
      remarks: e.note ?? '',
      additionalRemarks: '',
      approvedBy: '—',
      approvedOn: null,
      approvalRemark: ''
    }));
  }

  async daysheetTracker(input: { month: number; year: number }) {
    const tenantId = this.requireTenant();
    const { month, year } = input;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT 
        u."name" as "name",
        EXTRACT(DAY FROM d."date")::int as "day",
        SUM(COALESCE(d."minutes", 0))::int as "minutes"
      FROM "User" u
      LEFT JOIN "DaySheetEntry" d ON d."userId" = u."id" 
        AND d."tenantId" = ${tenantId}
        AND d."date" >= ${startDate}
        AND d."date" <= ${endDate}
        AND d."deletedAt" IS NULL
      WHERE u."tenantId" = ${tenantId}
        AND u."deletedAt" IS NULL
      GROUP BY u."id", u."name", EXTRACT(DAY FROM d."date")
      ORDER BY u."name" ASC
    `);

    // Transform into row-per-user format
    const userMap = new Map<string, any>();
    for (const r of rows) {
      if (!userMap.has(r.name)) {
        const row: any = { name: r.name, totalMinutes: 0 };
        for (let i = 1; i <= 31; i++) row[`d${i}`] = 0;
        userMap.set(r.name, row);
      }
      const userRow = userMap.get(r.name);
      if (r.day) {
        userRow[`d${r.day}`] = r.minutes;
        userRow.totalMinutes += r.minutes;
      }
    }

    return Array.from(userMap.values());
  }

  async statusTracker() {
    const tenantId = this.requireTenant();

    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT
        u."name" AS "name",
        COUNT(t."id")::int AS "total",
        SUM(CASE WHEN t."status" = 'PENDING_CLIENT' THEN 1 ELSE 0 END)::int AS pc,
        SUM(CASE WHEN t."status" = 'ASSIGNED' THEN 1 ELSE 0 END)::int AS ps,
        SUM(CASE WHEN t."status" = 'IN_PROGRESS' THEN 1 ELSE 0 END)::int AS wip,
        SUM(CASE WHEN t."status" = 'UNDER_REVIEW' THEN 1 ELSE 0 END)::int AS trw,
        0::int AS psr,
        0::int AS srcl,
        SUM(CASE WHEN t."status" = 'COMPLETED' THEN 1 ELSE 0 END)::int AS tcl,
        0::int AS billed,
        0::int AS bpn,
        0::int AS brec,
        SUM(CASE WHEN t."status" = 'CLOSED' THEN 1 ELSE 0 END)::int AS tclosed
      FROM "User" u
      LEFT JOIN "Task" t ON t."assigneeId" = u."id" AND t."deletedAt" IS NULL
      WHERE u."tenantId" = ${tenantId}
        AND u."deletedAt" IS NULL
      GROUP BY u."id", u."name"
      ORDER BY u."name" ASC
    `);

    return rows;
  }

  async revenueAnalysis(input: { financialYear?: string }) {
    const tenantId = this.requireTenant();
    const fy = input.financialYear?.trim();

    const whereFy = fy ? Prisma.sql`AND i."financialYear" = ${fy}` : Prisma.empty;

    const [serviceRows, userRows, companyRows] = await Promise.all([
      this.prisma.$queryRaw<
        Array<{
          workcategory: string;
          wip: number;
          overdue: number;
          completed: number;
          total: number;
          withoutFees: number;
        }>
      >(Prisma.sql`
        SELECT
          COALESCE(s."name", 'Uncategorized') AS workcategory,
          SUM(CASE WHEN t."status" NOT IN ('CLOSED','COMPLETED') THEN 1 ELSE 0 END)::int AS wip,
          SUM(CASE WHEN t."status" NOT IN ('CLOSED','COMPLETED') AND t."dueDate" IS NOT NULL AND t."dueDate" < NOW() THEN 1 ELSE 0 END)::int AS overdue,
          SUM(CASE WHEN t."status" IN ('CLOSED','COMPLETED') THEN 1 ELSE 0 END)::int AS completed,
          COUNT(*)::int AS total,
          SUM(CASE WHEN COALESCE(t."feeAmount", 0) <= 0 THEN 1 ELSE 0 END)::int AS "withoutFees"
        FROM "Task" t
        LEFT JOIN "ServiceCatalogItem" s ON s."id" = t."serviceId"
        WHERE t."tenantId" = ${tenantId}
          AND t."deletedAt" IS NULL
        GROUP BY s."name"
        ORDER BY total DESC
      `),
      this.prisma.$queryRaw<
        Array<{
          userName: string;
          wip: number;
          overdue: number;
          completed: number;
          total: number;
          withoutFees: number;
        }>
      >(Prisma.sql`
        SELECT
          COALESCE(u."name", 'Unassigned') AS "userName",
          SUM(CASE WHEN t."status" NOT IN ('CLOSED','COMPLETED') THEN 1 ELSE 0 END)::int AS wip,
          SUM(CASE WHEN t."status" NOT IN ('CLOSED','COMPLETED') AND t."dueDate" IS NOT NULL AND t."dueDate" < NOW() THEN 1 ELSE 0 END)::int AS overdue,
          SUM(CASE WHEN t."status" IN ('CLOSED','COMPLETED') THEN 1 ELSE 0 END)::int AS completed,
          COUNT(*)::int AS total,
          SUM(CASE WHEN COALESCE(t."feeAmount", 0) <= 0 THEN 1 ELSE 0 END)::int AS "withoutFees"
        FROM "Task" t
        LEFT JOIN "User" u ON u."id" = t."assigneeId"
        WHERE t."tenantId" = ${tenantId}
          AND t."deletedAt" IS NULL
        GROUP BY u."name"
        ORDER BY total DESC
      `),
      this.prisma.$queryRaw<
        Array<{
          companyId: string;
          companyName: string;
          billing: string;
          paymentReceived: string;
          tdsDeduction: string;
          waivedOff: string;
          outstanding: string;
        }>
      >(Prisma.sql`
        WITH bill AS (
          SELECT
            i."companyId" AS "companyId",
            COALESCE(SUM(il."amount"), 0) AS billing
          FROM "Invoice" i
          LEFT JOIN "InvoiceLine" il ON il."invoiceId" = i."id"
          WHERE i."tenantId" = ${tenantId}
            AND i."deletedAt" IS NULL
            ${whereFy}
          GROUP BY i."companyId"
        ),
        receipts AS (
          SELECT
            r."companyId" AS "companyId",
            COALESCE(SUM(r."amount"), 0) AS received
          FROM "Receipt" r
          WHERE r."tenantId" = ${tenantId}
            ${whereFy}
          GROUP BY r."companyId"
        ),
        adj AS (
          SELECT
            i."companyId" AS "companyId",
            COALESCE(SUM(CASE WHEN ia."type" = 'TDS' THEN ia."amount" ELSE 0 END), 0) AS tds,
            COALESCE(SUM(CASE WHEN ia."type" = 'WAIVER' THEN ia."amount" ELSE 0 END), 0) AS waiver
          FROM "Invoice" i
          LEFT JOIN "InvoiceAdjustment" ia ON ia."invoiceId" = i."id"
          WHERE i."tenantId" = ${tenantId}
            AND i."deletedAt" IS NULL
            ${whereFy}
          GROUP BY i."companyId"
        )
        SELECT
          c."id" AS "companyId",
          c."name" AS "companyName",
          COALESCE(b.billing, 0)::text AS billing,
          COALESCE(r.received, 0)::text AS "paymentReceived",
          COALESCE(a.tds, 0)::text AS "tdsDeduction",
          COALESCE(a.waiver, 0)::text AS "waivedOff",
          (COALESCE(b.billing, 0) - COALESCE(r.received, 0) - COALESCE(a.tds, 0) - COALESCE(a.waiver, 0))::text AS outstanding
        FROM "Company" c
        LEFT JOIN bill b ON b."companyId" = c."id"
        LEFT JOIN receipts r ON r."companyId" = c."id"
        LEFT JOIN adj a ON a."companyId" = c."id"
        WHERE c."tenantId" = ${tenantId}
          AND c."deletedAt" IS NULL
        ORDER BY c."name" ASC
      `),
    ]);

    const invoicesTotals = await this.prisma.$queryRaw<Array<{ total: string }>>(Prisma.sql`
      SELECT COALESCE(SUM(il."amount"), 0)::text AS total
      FROM "Invoice" i
      LEFT JOIN "InvoiceLine" il ON il."invoiceId" = i."id"
      WHERE i."tenantId" = ${tenantId}
        AND i."deletedAt" IS NULL
        ${whereFy}
    `);
    const receiptsTotals = await this.prisma.$queryRaw<Array<{ total: string }>>(Prisma.sql`
      SELECT COALESCE(SUM(r."amount"), 0)::text AS total
      FROM "Receipt" r
      WHERE r."tenantId" = ${tenantId}
        ${whereFy}
    `);

    return {
      workcategory: serviceRows,
      users: userRows,
      companies: companyRows,
      billingMethod: {
        taskBasedBills: invoicesTotals[0]?.total ?? '0',
        nonTaskBills: receiptsTotals[0]?.total ?? '0',
      },
      financialYear: fy ?? null,
      generatedAt: new Date().toISOString(),
    };
  }

  private requireTenant() {
    const tenantId = this.ctx.get().tenantId;
    if (!tenantId) throw new BadRequestException('Tenant context missing');
    return tenantId;
  }
}

