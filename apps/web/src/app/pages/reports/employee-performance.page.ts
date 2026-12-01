import { CommonModule } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { TableModule } from 'primeng/table'
import { CalendarModule } from 'primeng/calendar'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-employee-performance-report-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, TableModule, CalendarModule, TooltipModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-bar {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 0.25rem;
      padding: 1.5rem;
      display: flex;
      gap: 1rem;
      align-items: center;
    }
    .dark .filter-bar {
      background: #1e293b;
      border-color: #334155;
    }

    .filter-label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      margin-bottom: 0.5rem;
      display: block;
    }

    ::ng-deep .perf-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .perf-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .perf-table .p-datatable-thead > tr:first-child > th.points-header {
      background: #0f4c75 !important;
      color: white !important;
      letter-spacing: 1px;
    }

    ::ng-deep .perf-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .perf-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .resource-cell {
       text-align: left !important;
       font-weight: 700;
       color: #334155;
    }
    .dark .resource-cell { color: #f1f5f9; }

    .points-cell {
       font-weight: 800;
       color: #0f4c75;
    }
    .dark .points-cell { color: #3282b8; }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Employee Performance</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <div class="mb-6">
         <h1 class="text-sm font-bold text-slate-600 uppercase">Employee Performance Report</h1>
      </div>

      <!-- Filter Bar (Matches Image) -->
      <div class="filter-bar mb-8 shadow-sm">
        <div class="flex-1">
           <span class="filter-label">Report Period</span>
           <div class="flex items-center gap-2">
              <p-calendar [(ngModel)]="filters.from" dateFormat="dd-mm-yy" placeholder="From Date" styleClass="w-40" inputStyleClass="text-xs" appendTo="body"></p-calendar>
              <span class="text-slate-300">-</span>
              <p-calendar [(ngModel)]="filters.to" dateFormat="dd-mm-yy" placeholder="To Date" styleClass="w-40" inputStyleClass="text-xs" appendTo="body"></p-calendar>
           </div>
        </div>
        <div class="flex items-center gap-2 pt-5">
           <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
           <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-info" (click)="exportCsv()"></button>
        </div>
      </div>

      <!-- Table with Grouped Header -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table [value]="rows()" styleClass="perf-table" [loading]="loading()" [rows]="50" [paginator]="true">
          <ng-template pTemplate="header">
            <tr>
              <th rowspan="2" style="width: 50px">#</th>
              <th rowspan="2" style="text-align: left !important">Resource Name</th>
              <th rowspan="2">Manager Name</th>
              <th colspan="6" class="points-header">ERPCA POINTS</th>
            </tr>
            <tr>
              <th>Leaves</th>
              <th>Avg. Working Hours</th>
              <th>Daysheet Billable Hours</th>
              <th>Hours Spent on Assigned Task</th>
              <th>Total Overdues</th>
              <th>Total Points</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400">{{ i + 1 }}</td>
              <td class="resource-cell">{{ row.resourceName }}</td>
              <td>{{ row.managerName || '-' }}</td>
              <td>{{ row.leaves }}</td>
              <td>{{ row.avgWorkingHours | number:'1.1-1' }}</td>
              <td>{{ row.billableHours | number:'1.1-1' }}</td>
              <td>{{ row.billableHours | number:'1.1-1' }}</td> <!-- Using billable as proxy for assigned task hrs -->
              <td [class.text-red-500]="row.overdues > 0">{{ row.overdues }}</td>
              <td class="points-cell">{{ row.totalPoints }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="9" class="py-20 text-center text-slate-400 italic font-medium">No Records Found !!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeePerformanceReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filters = {
    from: new Date(new Date().getFullYear(), 0, 1),
    to: new Date()
  }

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    const params = {
      from: this.filters.from.toISOString(),
      to: this.filters.to.toISOString()
    }

    this.http.get<any[]>('/api/v1/insights/employee-performance', { params })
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
    const headers = ['Resource', 'Manager', 'Leaves', 'Avg Hrs', 'Billable', 'Overdues', 'Points']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [r.resourceName, r.managerName, r.leaves, r.avgWorkingHours, r.billableHours, r.overdues, r.totalPoints].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'employee_performance.csv'
    link.click()
  }
}
