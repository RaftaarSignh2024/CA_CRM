import { Routes } from '@angular/router'
import { authGuard } from './core/auth/auth.guard'
import { AppShellComponent } from './layout/app-shell.component'
import { AdjustmentsPageComponent } from './pages/billing/adjustments.page'
import { BillingPageComponent } from './pages/billing/billing.page'
import { InvoiceCreatePageComponent } from './pages/billing/invoice-create.page'
import { StructuredBillPageComponent } from './pages/billing/structured-bill.page'
import { AdjustmentCreatePageComponent } from './pages/billing/adjustment-create.page'
import { ReceiptsPageComponent } from './pages/billing/receipts.page'
import { BillRemindersPageComponent } from './pages/billing/bill-reminders.page'
import { ClientsPageComponent } from './pages/clients/clients.page'
import { CustomersPageComponent } from './pages/customers/customers.page'
import { CustomerCreatePageComponent } from './pages/customers/customer-create.page'
import { CustomerGroupsPageComponent } from './pages/customers/customer-groups.page'
import { CustomerIndexPageComponent } from './pages/customers/customer-index.page'
import { CustomerImportPageComponent } from './pages/customers/customer-import.page'
import { DashboardPageComponent } from './pages/dashboard/dashboard.page'
import { AttendancePageComponent } from './pages/attendance/attendance.page'
import { DaySheetPageComponent } from './pages/daysheet/daysheet.page'
import { ExpensesPageComponent } from './pages/expenses/expenses.page'
import { ExpenseCreatePageComponent } from './pages/expenses/expense-create.page'
import { InsightsPageComponent } from './pages/insights/insights.page'
import { LeadsPageComponent } from './pages/leads/leads.page'
import { VoucherRegisterPageComponent } from './pages/expenses/voucher-register.page'
import { MyVouchersPageComponent } from './pages/expenses/my-vouchers.page'
import { LoginPageComponent } from './pages/login/login.page'
import { MatrixPageComponent } from './pages/matrix/matrix.page'
import { PlaceholderPageComponent } from './pages/placeholder/placeholder.page'
import { ReportsPageComponent } from './pages/reports/reports.page'
import { AttendanceRegisterReportPageComponent } from './pages/reports/attendance-register.page'
import { ConsolidatedTaskReportPageComponent } from './pages/reports/consolidated-task-report.page'
import { TaskStatusTrackerReportPageComponent } from './pages/reports/task-status-tracker.page'
import { DaysheetTrackerReportPageComponent } from './pages/reports/daysheet-tracker.page'
import { DaysheetSummaryReportPageComponent } from './pages/reports/daysheet-summary.page'
import { DaysheetReportPageComponent } from './pages/reports/daysheet-report.page'
import { ProductiveHoursReportPageComponent } from './pages/reports/productive-hours.page'
import { DaysheetVsAttendanceReportPageComponent } from './pages/reports/daysheet-vs-attendance.page'
import { AttendanceSummaryReportPageComponent } from './pages/reports/attendance-summary.page'
import { CustomerDetailsReportPageComponent } from './pages/reports/customer-details.page'
import { CustomerAccountSummaryReportPageComponent } from './pages/reports/customer-account-summary.page'
import { PaymentOutstandingReportPageComponent } from './pages/reports/payment-outstanding.page'
import { CustomerServiceReportPageComponent } from './pages/reports/customer-service.page'
import { InvoiceSummaryReportPageComponent } from './pages/reports/invoice-summary.page'
import { InvoiceDetailedReportPageComponent } from './pages/reports/invoice-detailed.page'
import { ReceiptReportPageComponent } from './pages/reports/receipt-report.page'
import { MonthlyCostReportPageComponent } from './pages/reports/monthly-cost.page'
import { CustomerCostAnalysisReportPageComponent } from './pages/reports/customer-cost-analysis.page'
import { UserCostAnalysisReportPageComponent } from './pages/reports/user-cost-analysis.page'
import { EmployeePerformanceReportPageComponent } from './pages/reports/employee-performance.page'
import { ResourceUtilizationReportPageComponent } from './pages/reports/resource-utilization.page'
import { LoginReportPageComponent } from './pages/reports/login-report.page'
import { EmployeeMasterReportPageComponent } from './pages/reports/employee-master.page'
import { OrganizationStructurePageComponent } from './pages/setup/organization-structure.page'
import { ProfilePageComponent } from './pages/profile/profile.page'
import { ProfileEditPageComponent } from './pages/profile/profile-edit.page'
import { DepartmentsPageComponent } from './pages/setup/departments.page'
import { InwardLocationPageComponent } from './pages/setup/inward-location.page'
import { RolesPageComponent } from './pages/setup/roles.page'
import { WorkCategoryPageComponent } from './pages/setup/work-category.page'
import { TeamPageComponent } from './pages/setup/team.page'
import { TaskboardPageComponent } from './pages/taskboard/taskboard.page'
import { TaskboardBirdEyePageComponent } from './pages/taskboard/bird-eye.page'
import { TaskboardListViewPageComponent } from './pages/taskboard/list-view.page'
import { CreateSchedulePageComponent } from './pages/taskboard/create-schedule.page'
import { TeamSchedulePageComponent } from './pages/taskboard/team-schedule.page'
import { ScheduleMonthViewPageComponent } from './pages/taskboard/schedule-month-view.page'
import { MySchedulePageComponent } from './pages/taskboard/my-schedule.page'
import { TasksPageComponent } from './pages/tasks/tasks.page'
import { TaskCreatePageComponent } from './pages/tasks/task-create.page'
import { ClientWorkReminderPageComponent } from './pages/tasks/client-work-reminder.page'
import { SendRemindersPageComponent } from './pages/tasks/send-reminders.page'
import { InwardCreatePageComponent } from './pages/inward/inward-create.page'
import { InwardRegisterPageComponent } from './pages/inward/inward-register.page'
import { OutwardCreatePageComponent } from './pages/outward/outward-create.page'
import { OutwardRegisterPageComponent } from './pages/outward/outward-register.page'
import { TimeTrackerPageComponent } from './pages/time-tracker/time-tracker.page'
import { TimePageComponent } from './pages/time/time.page'
import { UsersPageComponent } from './pages/users/users.page'
import { UserCreatePageComponent } from './pages/users/user-create.page'
import { UserEditPageComponent } from './pages/users/user-edit.page'
import { UserImportPageComponent } from './pages/users/user-import.page'
import { UserOrgPageComponent } from './pages/users/user-org.page'
import { WorkflowPageComponent } from './pages/workflow/workflow.page'
import { WorkflowManagePageComponent } from './pages/workflow/workflow-manage.page'
import { ReviewBoardPageComponent } from './pages/review-board/review-board.page'
import { ChecklistImportPageComponent } from './pages/workflow/checklist-import.page'
import { CustomerGroupImportPageComponent } from './pages/customers/customer-group-import.page'
import { TaskImportPageComponent } from './pages/tasks/task-import.page'
import { BillImportPageComponent } from './pages/billing/bill-import.page'
import { DscImportPageComponent } from './pages/setup/dsc-import.page'
import { DscCreatePageComponent } from './pages/setup/dsc-create.page'
import { DscRegisterPageComponent } from './pages/setup/dsc-register.page'
import { LeaveRegisterPageComponent } from './pages/setup/leave-register.page'
import { DocumentRepositoryPageComponent } from './pages/setup/document-repository.page'
import { PasswordRepositoryPageComponent } from './pages/setup/password-repository.page'
import { AccountSettingsPageComponent } from './pages/setup/account-settings.page'
import { IntegrationPageComponent } from './pages/integration/integration.page'
import { WhatsNewPageComponent } from './pages/whats-new/whats-new.page'
import { ReferEarnPageComponent } from './pages/refer-earn/refer-earn.page'

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app/dashboard' },
  { path: 'login', component: LoginPageComponent },
  {
    path: 'app',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardPageComponent },
      { path: 'insights', component: InsightsPageComponent },
      { path: 'users', component: UsersPageComponent },
      { path: 'users/new', component: UserCreatePageComponent },
      { path: 'users/import', component: UserImportPageComponent },
      { path: 'users/:id', component: UserEditPageComponent },
      { path: 'users/organization-structure', component: OrganizationStructurePageComponent },
      { path: 'customers/groups', component: CustomerGroupsPageComponent },
      { path: 'customers/index', component: CustomerIndexPageComponent },
      { path: 'customers/new', component: CustomerCreatePageComponent },
      { path: 'customers', component: CustomersPageComponent },
      { path: 'clients', component: ClientsPageComponent },
      { path: 'workflow', component: WorkflowPageComponent },
      { path: 'workflow/manage/:departmentId', component: WorkflowManagePageComponent },
      { path: 'taskboard', component: TaskboardBirdEyePageComponent },
      { path: 'taskboard/bird-eye-view', component: TaskboardBirdEyePageComponent },
      { path: 'taskboard/list-view', component: TaskboardListViewPageComponent },
      { path: 'taskboard/create-schedule', component: CreateSchedulePageComponent },
      { path: 'taskboard/team-schedule', component: TeamSchedulePageComponent },
      { path: 'taskboard/schedule-month-view', component: ScheduleMonthViewPageComponent },
      { path: 'taskboard/my-schedule', component: MySchedulePageComponent },
      { path: 'attendance', component: AttendancePageComponent },
      { path: 'expenses', component: ExpensesPageComponent },
      { path: 'expenses/new', component: ExpenseCreatePageComponent },
      { path: 'expenses/book', component: ExpensesPageComponent },
      { path: 'expenses/my-vouchers', component: MyVouchersPageComponent },
      { path: 'expenses/voucher-register', component: VoucherRegisterPageComponent },
      { path: 'daysheet', component: DaySheetPageComponent },
      { path: 'leads', component: LeadsPageComponent },
      { path: 'review-board', component: ReviewBoardPageComponent },
      { path: 'matrix', component: MatrixPageComponent },
      { path: 'reports', component: ReportsPageComponent },
      { path: 'reports/consolidated-task-report', component: ConsolidatedTaskReportPageComponent },
      { path: 'reports/task-status-tracker', component: TaskStatusTrackerReportPageComponent },
      { path: 'reports/mis', component: PlaceholderPageComponent, data: { title: 'MIS' } },
      { path: 'reports/daysheet-tracker', component: DaysheetTrackerReportPageComponent },
      { path: 'reports/daysheet', component: DaysheetReportPageComponent },
      { path: 'reports/daysheet-summary', component: DaysheetSummaryReportPageComponent },
      { path: 'reports/attendance-register', component: AttendanceRegisterReportPageComponent },
      { path: 'reports/productive-hours', component: ProductiveHoursReportPageComponent },
      { path: 'reports/daysheet-vs-attendance', component: DaysheetVsAttendanceReportPageComponent },
      { path: 'reports/attendance-summary', component: AttendanceSummaryReportPageComponent },
      { path: 'reports/customer-details', component: CustomerDetailsReportPageComponent },
      { path: 'reports/customer-account-summary', component: CustomerAccountSummaryReportPageComponent },
      { path: 'reports/customer-groupwise-account-summary', component: PlaceholderPageComponent, data: { title: 'Customer Groupwise Account Summary' } },
      { path: 'reports/customer-service-report', component: CustomerServiceReportPageComponent },
      { path: 'reports/invoice-summary', component: InvoiceSummaryReportPageComponent },
      { path: 'reports/payment-outstanding', component: PaymentOutstandingReportPageComponent },
      { path: 'reports/invoice-detailed', component: InvoiceDetailedReportPageComponent },
      { path: 'reports/receipt-report', component: ReceiptReportPageComponent },
      { path: 'reports/monthly-cost', component: MonthlyCostReportPageComponent },
      { path: 'reports/customer-cost-analysis', component: CustomerCostAnalysisReportPageComponent },
      { path: 'reports/user-cost-analysis', component: UserCostAnalysisReportPageComponent },
      { path: 'reports/employee-performance', component: EmployeePerformanceReportPageComponent },
      { path: 'reports/resource-utilization', component: ResourceUtilizationReportPageComponent },
      { path: 'reports/login-report', component: LoginReportPageComponent },
      { path: 'reports/employee-master', component: EmployeeMasterReportPageComponent },
      { path: 'reports/custom-report', component: PlaceholderPageComponent, data: { title: 'Custom Report' } },
      { path: 'tasks', component: TasksPageComponent },
      { path: 'tasks/new', component: TaskCreatePageComponent },
      { path: 'time-tracker', component: TimeTrackerPageComponent },
      { path: 'time', component: TimePageComponent },
      { path: 'billing', component: BillingPageComponent },
      { path: 'billing/new-ad-hoc', component: InvoiceCreatePageComponent, data: { title: 'New Ad-hoc' } },
      { path: 'billing/new-bill-structured', component: StructuredBillPageComponent, data: { title: 'New Bill (Structured)' } },
      { path: 'billing/register', component: BillingPageComponent },
      { path: 'billing/receipts', component: ReceiptsPageComponent },
      { path: 'billing/credit-notes', component: AdjustmentsPageComponent, data: { title: 'Credit notes', type: 'CREDIT' } },
      { path: 'billing/credit-notes/new', component: AdjustmentCreatePageComponent, data: { title: 'New Credit Note', type: 'CREDIT' } },
      { path: 'billing/debit-notes', component: AdjustmentsPageComponent, data: { title: 'Debit notes', type: 'DEBIT' } },
      { path: 'billing/debit-notes/new', component: AdjustmentCreatePageComponent, data: { title: 'New Debit Note', type: 'DEBIT' } },
      { path: 'import/users', component: UserImportPageComponent },
      { path: 'import/customers', component: CustomerImportPageComponent },
      { path: 'import/customer-groups', component: CustomerGroupImportPageComponent },
      { path: 'import/checklists', component: ChecklistImportPageComponent },
      { path: 'import/tasks', component: TaskImportPageComponent },
      { path: 'import/bills', component: BillImportPageComponent },
      { path: 'import/dsc-data', component: DscImportPageComponent },
      { path: 'dsc-register', component: DscRegisterPageComponent },
      { path: 'new-dsc', component: DscCreatePageComponent },
      { path: 'dsc-edit/:id', component: DscCreatePageComponent },
      { path: 'setup/departments', component: DepartmentsPageComponent },
      { path: 'setup/roles', component: RolesPageComponent },
      { path: 'setup/work-category', component: WorkCategoryPageComponent },
      { path: 'setup/team', component: TeamPageComponent },
      { path: 'setup/organization-structure', component: OrganizationStructurePageComponent },
      { path: 'setup/account-settings', component: AccountSettingsPageComponent },
      { path: 'setup/inward-location', component: InwardLocationPageComponent },
      { path: 'profile-settings', component: ProfilePageComponent },
      { path: 'profile-settings/edit', component: ProfileEditPageComponent },
      { path: 'change-password', component: PlaceholderPageComponent, data: { title: 'Change password' } },
      { path: 'my-todo', component: PlaceholderPageComponent, data: { title: 'My to-do' } },
      { path: 'integration', component: IntegrationPageComponent },
      { path: 'whats-new', component: WhatsNewPageComponent },
      { path: 'refer-earn', component: ReferEarnPageComponent },
      { path: 'leave-register', component: LeaveRegisterPageComponent },
      { path: 'document-repository', component: DocumentRepositoryPageComponent },
      { path: 'password-repository', component: PasswordRepositoryPageComponent },
      { path: 'send-reminders', component: SendRemindersPageComponent },
      { path: 'bill-reminders', component: BillRemindersPageComponent },
      { path: 'client-work-reminder', component: ClientWorkReminderPageComponent },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: 'app/dashboard' },
]
