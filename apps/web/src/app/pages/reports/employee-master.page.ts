import { DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'

@Component({
  selector: 'app-employee-master-report-page',
  standalone: true,
  imports: [DatePipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-section {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      padding: 1.5rem;
      display: flex;
      gap: 1rem;
      align-items: center;
    }
    .dark .filter-section {
      background: #1e293b;
      border-color: #334155;
    }

    ::ng-deep .master-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 1rem !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .master-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .master-table .p-datatable-tbody > tr > td {
      padding: 0.75rem 1rem !important;
      font-size: 12px !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .master-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .group-header {
      background: #f1f5f9 !important;
      font-weight: 800 !important;
      color: #1e293b !important;
      font-size: 11px !important;
      padding: 0.75rem 1rem !important;
    }
    .dark .group-header {
      background: #0f172a !important;
      color: #f1f5f9 !important;
    }

    .emp-name {
      color: #1e293b;
      font-weight: 600;
    }
    .dark .emp-name { color: #f1f5f9; }

    .designation-badge {
      font-size: 10px;
      color: #64748b;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Employee Master Report</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <div class="mb-6">
         <h1 class="text-sm font-bold text-slate-600 uppercase">Employee Master Report</h1>
      </div>

      <!-- Filters -->
      <div class="filter-section mb-8 shadow-sm">
        <input pInputText type="text" [(ngModel)]="filters.search" placeholder="Enter Resource Name" class="w-64 p-inputtext-sm">
        <p-dropdown [options]="roleOptions" [(ngModel)]="filters.role" placeholder="ALL" styleClass="w-40 border-slate-200" appendTo="body"></p-dropdown>
        <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-info p-button-outlined" (click)="exportCsv()"></button>
      </div>

      <!-- Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table [value]="rows()" rowGroupMode="subheader" groupRowsBy="managerName" styleClass="master-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 50px">#</th>
              <th>Employee Name</th>
              <th>Designation</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Active Tasks</th>
              <th>Date of Joining</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="groupheader" let-row>
            <tr pRowGroupHeader class="group-header">
              <td colspan="7">
                <i class="pi pi-chevron-down mr-2 text-[10px]"></i>
                Partner Name: {{ row.managerName }}
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-rowIndex="rowIndex">
            <tr>
              <td class="text-slate-400">{{ rowIndex + 1 }}</td>
              <td class="emp-name">{{ row.name }}</td>
              <td class="designation-badge">{{ row.designation || '-' }}</td>
              <td class="text-blue-600">{{ row.email }}</td>
              <td class="text-slate-600">{{ row.phone || '-' }}</td>
              <td class="text-center font-bold text-orange-600">{{ row.activeTasks }}</td>
              <td>{{ row.joiningDate | date:'dd MMMM, yyyy' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="7" class="py-20 text-center text-slate-400 italic font-medium">No employee records found.</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeMasterReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filters = {
    search: '',
    role: 'ALL'
  }

  roleOptions = [
    { label: 'ALL', value: 'ALL' },
    { label: 'PARTNER', value: 'PARTNER' },
    { label: 'STAFF', value: 'STAFF' },
    { label: 'ADMIN', value: 'ADMIN' }
  ]

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    const params: any = {}
    if (this.filters.search) params.search = this.filters.search
    if (this.filters.role !== 'ALL') params.role = this.filters.role

    this.http.get<any[]>('/api/v1/insights/employee-master', { params })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.rows.set(res || [])
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  exportCsv() {
    const data = this.rows()
    if (!data.length) return
    const headers = ['Manager', 'Name', 'Designation', 'Email', 'Phone', 'Active Tasks', 'Joining Date']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [`"${r.managerName}"`, r.name, r.designation, r.email, r.phone, r.activeTasks, r.joiningDate].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'employee_master_report.csv'
    link.click()
  }
}
