import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { InsightsService } from './insights.service';

@UseGuards(AuthGuard('jwt'))
@Controller('insights')
export class InsightsController {
  constructor(private readonly insights: InsightsService) {}

  @Permissions('dashboard.read')
  @Get('task')
  taskInsights() {
    return this.insights.taskInsights();
  }

  @Permissions('dashboard.read')
  @Get('revenue')
  revenue(@Query('financialYear') financialYear?: string) {
    return this.insights.revenueAnalysis({ financialYear });
  }

  @Permissions('dashboard.read')
  @Get('status-tracker')
  statusTracker() {
    return this.insights.statusTracker();
  }

  @Permissions('dashboard.read')
  @Get('daysheet-tracker')
  daysheetTracker(@Query('month') month?: string, @Query('year') year?: string) {
    const m = Number(month) || new Date().getMonth() + 1;
    const y = Number(year) || new Date().getFullYear();
    return this.insights.daysheetTracker({ month: m, year: y });
  }

  @Permissions('dashboard.read')
  @Get('daysheet-summary')
  daysheetSummary(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('clientId') clientId?: string,
    @Query('priority') priority?: string
  ) {
    const f = from ? new Date(from) : new Date();
    const t = to ? new Date(to) : new Date();
    return this.insights.daysheetSummary({ from: f, to: t, clientId, priority });
  }

  @Permissions('dashboard.read')
  @Get('daysheet-report')
  daysheetReport(@Query('from') from?: string, @Query('to') to?: string) {
    const f = from ? new Date(from) : new Date();
    const t = to ? new Date(to) : new Date();
    return this.insights.daysheetReport({ from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('attendance-register')
  attendanceRegister(@Query('month') month?: string, @Query('year') year?: string) {
    const m = Number(month) || new Date().getMonth() + 1;
    const y = Number(year) || new Date().getFullYear();
    return this.insights.attendanceRegister({ month: m, year: y });
  }

  @Permissions('dashboard.read')
  @Get('productive-hours')
  productiveHours(@Query('from') from?: string, @Query('to') to?: string) {
    const f = from ? new Date(from) : new Date();
    const t = to ? new Date(to) : new Date();
    return this.insights.productiveHours({ from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('daysheet-vs-attendance')
  daysheetVsAttendance(@Query('date') date?: string) {
    const d = date ? new Date(date) : new Date();
    return this.insights.daysheetVsAttendance({ date: d });
  }

  @Permissions('dashboard.read')
  @Get('attendance-summary')
  attendanceSummary(@Query('month') month?: string, @Query('year') year?: string) {
    const m = Number(month) || new Date().getMonth() + 1;
    const y = Number(year) || new Date().getFullYear();
    return this.insights.attendanceSummary({ month: m, year: y });
  }

  @Permissions('dashboard.read')
  @Get('customer-report')
  customerReport(
    @Query('accountManagerId') accountManagerId?: string,
    @Query('status') status?: string,
    @Query('groupId') groupId?: string
  ) {
    return this.insights.customerReport({ accountManagerId, status, groupId });
  }

  @Permissions('dashboard.read')
  @Get('customer-account-summary')
  customerAccountSummary(
    @Query('companyId') companyId?: string,
    @Query('accountManagerId') accountManagerId?: string,
    @Query('clientId') clientId?: string,
    @Query('groupId') groupId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    const f = from ? new Date(from) : new Date(new Date().getFullYear(), 3, 1);
    const t = to ? new Date(to) : new Date(new Date().getFullYear() + 1, 2, 31);
    return this.insights.customerAccountSummary({ companyId, accountManagerId, clientId, groupId, from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('outstanding-payment')
  outstandingPayment(
    @Query('accountManagerId') accountManagerId?: string,
    @Query('groupId') groupId?: string
  ) {
    return this.insights.outstandingPaymentReport({ accountManagerId, groupId });
  }

  @Permissions('dashboard.read')
  @Get('customer-service')
  customerService(@Query('groupId') groupId?: string) {
    return this.insights.customerServiceReport({ groupId });
  }

  @Permissions('dashboard.read')
  @Get('invoice-summary')
  invoiceSummary(
    @Query('clientId') clientId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    const f = from ? new Date(from) : new Date(new Date().getFullYear(), 0, 1);
    const t = to ? new Date(to) : new Date();
    return this.insights.invoiceSummaryReport({ clientId, from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('invoice-detailed')
  invoiceDetailed(
    @Query('clientId') clientId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    const f = from ? new Date(from) : new Date(new Date().getFullYear(), 0, 1);
    const t = to ? new Date(to) : new Date();
    return this.insights.invoiceDetailedReport({ clientId, from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('receipt-report')
  receiptReport(
    @Query('clientId') clientId?: string,
    @Query('companyId') companyId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    const f = from ? new Date(from) : new Date(new Date().getFullYear(), 0, 1);
    const t = to ? new Date(to) : new Date();
    return this.insights.receiptReport({ clientId, companyId, from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('monthly-cost')
  monthlyCost(@Query('month') month?: string, @Query('year') year?: string) {
    const m = Number(month) || new Date().getMonth() + 1;
    const y = Number(year) || new Date().getFullYear();
    return this.insights.monthlyCostReport({ month: m, year: y });
  }

  @Permissions('dashboard.read')
  @Get('customer-cost-analysis')
  customerCostAnalysis(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('groupId') groupId?: string,
    @Query('accountManagerId') accountManagerId?: string
  ) {
    const f = from ? new Date(from) : new Date(new Date().getFullYear(), 0, 1);
    const t = to ? new Date(to) : new Date();
    return this.insights.customerCostAnalysis({ from: f, to: t, groupId, accountManagerId });
  }

  @Permissions('dashboard.read')
  @Get('user-cost-analysis')
  userCostAnalysis(
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    const f = from ? new Date(from) : new Date(new Date().getFullYear(), 0, 1);
    const t = to ? new Date(to) : new Date();
    return this.insights.userCostAnalysis({ from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('employee-performance')
  employeePerformance(
    @Query('from') from?: string,
    @Query('to') to?: string
  ) {
    const f = from ? new Date(from) : new Date(new Date().getFullYear(), 0, 1);
    const t = to ? new Date(to) : new Date();
    return this.insights.employeePerformance({ from: f, to: t });
  }

  @Permissions('dashboard.read')
  @Get('resource-utilization')
  resourceUtilization(@Query('year') year?: string) {
    const y = Number(year) || new Date().getFullYear();
    return this.insights.resourceUtilization({ year: y });
  }

  @Permissions('dashboard.read')
  @Get('login-report')
  loginReport() {
    return this.insights.loginReport();
  }

  @Permissions('dashboard.read')
  @Get('employee-master')
  employeeMasterReport(
    @Query('search') search?: string,
    @Query('role') role?: string
  ) {
    return this.insights.employeeMasterReport({ search, role });
  }

  @Permissions('dashboard.read')
  @Get('org-structure')
  orgStructure() {
    return this.insights.orgStructure();
  }
}

