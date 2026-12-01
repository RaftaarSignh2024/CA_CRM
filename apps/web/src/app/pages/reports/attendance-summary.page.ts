import { NgFor, NgIf, NgClass, DecimalPipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-attendance-summary-report-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, DecimalPipe, FormsModule, ButtonModule, DropdownModule, TableModule, TooltipModule],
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
      border-radius: 0.75rem;
    }
    .dark .filter-bar {
      background: #1e293b;
      border-color: #334155;
    }

    ::ng-deep .summary-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .summary-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    ::ng-deep .summary-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .summary-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .name-col { text-align: left !important; width: 220px; font-weight: 600; }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Attendance Summary</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Header -->
      <div class="mb-8 flex items-center justify-between">
         <div>
            <div class="flex items-center gap-2 mb-1">
               <i class="pi pi-chart-bar text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
            </div>
            <p class="text-sm text-slate-500">Attendance Summary</p>
         </div>
         <div class="flex items-center gap-2">
            <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
            <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
         </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar p-4 flex items-center gap-3 mb-8 shadow-sm">
        <p-dropdown [options]="monthOptions" [(ngModel)]="selectedMonth" styleClass="w-40 border-slate-200" appendTo="body"></p-dropdown>
        <p-dropdown [options]="yearOptions" [(ngModel)]="selectedYear" styleClass="w-32 border-slate-200" appendTo="body"></p-dropdown>
        
        <div class="flex items-center gap-2 ml-auto">
           <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
           <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-outlined p-button-info"></button>
        </div>
      </div>

      <!-- Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm">
        <p-table [value]="rows()" styleClass="summary-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th class="name-col">Employee Name</th>
              <th>Employee Code</th>
              <th>Designation</th>
              <th>Reporting To</th>
              <th>Total Days in month</th>
              <th>Non working days</th>
              <th>Days present</th>
              <th>Absent days</th>
              <th>Paid Leaves</th>
              <th>Unpaid Leaves</th>
              <th class="bg-blue-50/50 dark:bg-blue-900/10 font-bold">Payable days</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td>{{ i + 1 }}</td>
              <td class="name-col text-slate-700 dark:text-slate-200">{{ row.name }}</td>
              <td>{{ row.code }}</td>
              <td>{{ row.designation }}</td>
              <td>{{ row.reportingTo }}</td>
              <td>{{ row.totalDays }}</td>
              <td>{{ row.nonWorkingDays }}</td>
              <td class="text-emerald-600 font-bold">{{ row.presentDays }}</td>
              <td class="text-red-600">{{ row.absentDays }}</td>
              <td class="text-blue-600">{{ row.paidLeaves }}</td>
              <td class="text-orange-600">{{ row.unpaidLeaves }}</td>
              <td class="bg-blue-50/50 dark:bg-blue-900/10 font-bold text-blue-700">{{ row.payableDays }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="12" class="py-20 text-center text-slate-400 italic">No attendance records found.</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceSummaryReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  selectedMonth = new Date().getMonth() + 1
  selectedYear = new Date().getFullYear()

  readonly monthOptions = [
    { label: 'January', value: 1 }, { label: 'February', value: 2 },
    { label: 'March', value: 3 }, { label: 'April', value: 4 },
    { label: 'May', value: 5 }, { label: 'June', value: 6 },
    { label: 'July', value: 7 }, { label: 'August', value: 8 },
    { label: 'September', value: 9 }, { label: 'October', value: 10 },
    { label: 'November', value: 11 }, { label: 'December', value: 12 }
  ]
  readonly yearOptions = Array.from({ length: 5 }, (_, i) => ({ label: String(2023 + i), value: 2023 + i }))
  
  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    const params = { month: this.selectedMonth.toString(), year: this.selectedYear.toString() }
    this.http.get<any[]>('/api/v1/insights/attendance-summary', { params })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.rows.set(res || [])
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }
}
