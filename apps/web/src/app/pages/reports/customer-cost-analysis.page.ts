import { NgClass, DecimalPipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit, Pipe, PipeTransform } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { CalendarModule } from 'primeng/calendar'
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
  selector: 'app-customer-cost-analysis-report-page',
  standalone: true,
  imports: [NgClass, DecimalPipe, FormsModule, ButtonModule, DropdownModule, TableModule, CalendarModule, TooltipModule, MinToHmPipe],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-matrix {
      background: white;
      border: 1px solid #e2e8f0;
      display: grid;
      grid-template-columns: 1fr 1fr 1fr auto;
      border-radius: 4px;
      overflow: hidden;
    }
    .dark .filter-matrix {
      background: #1e293b;
      border-color: #334155;
    }

    .filter-cell {
      padding: 0.75rem 1rem;
      border-right: 1px solid #e2e8f0;
    }
    .dark .filter-cell {
      border-right-color: #334155;
    }
    .filter-cell:last-child { border-right: none; }

    .filter-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: #64748b;
      margin-bottom: 0.5rem;
      display: block;
    }

    ::ng-deep .analysis-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .analysis-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .analysis-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .analysis-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .profit-positive { color: #10b981; font-weight: 700; }
    .profit-negative { color: #ef4444; font-weight: 700; }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Customer Cost analysis</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Header -->
      <div class="mb-8">
         <h1 class="text-sm font-bold text-slate-500 uppercase tracking-tight">Customer Cost analysis</h1>
      </div>

      <!-- Filter Matrix (Matches Image) -->
      <div class="filter-matrix mb-8 shadow-sm">
        <div class="filter-cell">
          <span class="filter-label">Report period</span>
          <p-calendar [(ngModel)]="rangeDates" selectionMode="range" [readonlyInput]="true" styleClass="w-full" inputStyleClass="border-none p-0 text-sm" appendTo="body" placeholder="Select Period"></p-calendar>
        </div>
        <div class="filter-cell">
          <span class="filter-label">Customer Group</span>
          <p-dropdown [options]="groupOptions()" [(ngModel)]="filters.groupId" placeholder="Select Customer Group" styleClass="w-full border-none shadow-none text-sm" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
        <div class="filter-cell">
          <span class="filter-label">Account Manager</span>
          <p-dropdown [options]="managerOptions()" [(ngModel)]="filters.accountManagerId" placeholder="Select Account Manager" styleClass="w-full border-none shadow-none text-sm" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
        <div class="filter-cell flex items-center justify-center px-6 bg-slate-50/50 dark:bg-slate-800/30">
          <div class="flex flex-col gap-2">
             <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
             <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-outlined p-button-info" (click)="exportCsv()"></button>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table [value]="rows()" styleClass="analysis-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 50px">#</th>
              <th style="text-align: left !important; width: 300px">Customer Name</th>
              <th>Total Hours Spent</th>
              <th>Staff Cost (₹)</th>
              <th>Billing (₹)</th>
              <th>Profit / Loss (₹)</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400">{{ i + 1 }}</td>
              <td style="text-align: left !important" class="font-bold text-slate-700 dark:text-slate-200">{{ row.customerName }}</td>
              <td>{{ row.totalMinutes | minToHm }}</td>
              <td class="text-slate-600">{{ row.staffCost | number:'1.2-2' }}</td>
              <td class="font-bold text-blue-600">{{ row.billing | number:'1.2-2' }}</td>
              <td [ngClass]="row.profit >= 0 ? 'profit-positive' : 'profit-negative'">
                 {{ row.profit | number:'1.2-2' }}
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="6" class="py-20 text-center text-slate-400 italic font-medium">No Data Found!!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerCostAnalysisReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  rangeDates: Date[] = [new Date(new Date().getFullYear(), 0, 1), new Date()]
  filters = {
    groupId: null,
    accountManagerId: null
  }

  groupOptions = signal<any[]>([])
  managerOptions = signal<any[]>([])

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.fetchOptions()
    this.loadData()
  }

  fetchOptions() {
     this.http.get<any[]>('/api/v1/client-groups').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.groupOptions.set(res.map(g => ({ label: g.name, value: g.id })))
     })
     this.http.get<any[]>('/api/v1/users').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.managerOptions.set(res.map(u => ({ label: u.name, value: u.id })))
     })
  }

  loadData() {
    if (!this.rangeDates || !this.rangeDates[0] || !this.rangeDates[1]) return
    
    this.loading.set(true)
    const params: any = {
      from: this.rangeDates[0].toISOString(),
      to: this.rangeDates[1].toISOString()
    }
    if (this.filters.groupId) params.groupId = this.filters.groupId
    if (this.filters.accountManagerId) params.accountManagerId = this.filters.accountManagerId

    this.http.get<any[]>('/api/v1/insights/customer-cost-analysis', { params })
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
    const headers = ['Customer', 'Hours', 'Staff Cost', 'Billing', 'Profit']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [`"${r.customerName}"`, r.totalMinutes, r.staffCost, r.billing, r.profit].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'customer_cost_analysis.csv'
    link.click()
  }
}
