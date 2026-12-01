import { NgFor, NgIf, NgClass, DecimalPipe, DatePipe, UpperCasePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit, Pipe, PipeTransform } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { TooltipModule } from 'primeng/tooltip'

@Pipe({ name: 'minToHm', standalone: true })
export class MinToHmPipe implements PipeTransform {
  transform(minutes: number): string {
    if (!minutes || minutes === 0) return '-'
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
  }
}

@Component({
  selector: 'app-monthly-cost-report-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, ButtonModule, DropdownModule, TableModule, TooltipModule, MinToHmPipe],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
      padding: 1rem;
    }
    .dark .filter-card {
      background: #1e293b;
      border-color: #334155;
    }

    .cost-sheet-header {
      padding: 1.5rem;
      text-align: center;
      background: white;
      border-bottom: 1px solid #e2e8f0;
    }
    .dark .cost-sheet-header {
      background: #1e293b;
      border-color: #334155;
    }

    ::ng-deep .cost-table .p-datatable-thead > tr > th {
      background: #0f4c75 !important;
      color: white !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #3282b8 !important;
      text-align: center !important;
    }

    ::ng-deep .cost-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .cost-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .member-col {
      text-align: left !important;
      font-weight: 700;
      color: #334155;
    }
    .dark .member-col { color: #f1f5f9; }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Header Title -->
      <div class="mb-6">
         <h1 class="text-sm font-bold text-slate-600 uppercase">Resource monthly cost Register</h1>
      </div>

      <!-- Filters (Matches Image) -->
      <div class="filter-card flex items-center gap-3 mb-8 shadow-sm">
        <p-dropdown [options]="monthOptions" [(ngModel)]="selectedMonth" styleClass="w-32 border-slate-200" appendTo="body"></p-dropdown>
        <p-dropdown [options]="yearOptions" [(ngModel)]="selectedYear" styleClass="w-32 border-slate-200" appendTo="body"></p-dropdown>
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-info" (click)="exportCsv()"></button>
      </div>

      <!-- Cost Sheet Section -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
         <div class="cost-sheet-header">
            <h2 class="text-lg font-extrabold text-slate-800 dark:text-white uppercase tracking-wider">
               {{ getMonthName(selectedMonth) }}- {{ selectedYear }} COST SHEET
            </h2>
         </div>

        <p-table [value]="rows()" styleClass="cost-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 50px">#</th>
              <th style="text-align: left !important">Team Member</th>
              <th>Reporting Manager</th>
              <th>Billable Hrs</th>
              <th>Ad-Hoc</th>
              <th>Non-Billable</th>
              <th>Total Hrs. Spent</th>
              <th>Your Cost</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400">{{ i + 1 }}</td>
              <td class="member-col">{{ row.teamMember }}</td>
              <td>{{ row.reportingManager || '-' }}</td>
              <td>{{ row.billable | minToHm }}</td>
              <td>{{ row.adhoc | minToHm }}</td>
              <td>{{ row.nonBillable | minToHm }}</td>
              <td class="font-bold text-blue-600">{{ row.total | minToHm }}</td>
              <td class="font-extrabold text-emerald-600">₹{{ row.cost | number:'1.2-2' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="8" class="py-20 text-center text-slate-400 italic font-medium">No records found!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthlyCostReportPageComponent implements OnInit {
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

  getMonthName(m: number) {
     return this.monthOptions.find(opt => opt.value === m)?.label || ''
  }

  loadData() {
    this.loading.set(true)
    const params = { month: this.selectedMonth.toString(), year: this.selectedYear.toString() }
    this.http.get<any[]>('/api/v1/insights/monthly-cost', { params })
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
    const headers = ['Team Member', 'Manager', 'Billable', 'Adhoc', 'Non-Billable', 'Total', 'Cost']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [r.teamMember, r.reportingManager, r.billable, r.adhoc, r.nonBillable, r.total, r.cost].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `monthly_cost_${this.getMonthName(this.selectedMonth)}_${this.selectedYear}.csv`
    link.click()
  }
}
