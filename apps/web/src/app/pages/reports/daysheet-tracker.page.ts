import { NgFor, NgClass } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit, computed, Pipe, PipeTransform } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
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
  selector: 'app-daysheet-tracker-report-page',
  standalone: true,
  imports: [NgFor, NgClass, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule, MinToHmPipe],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    ::ng-deep .tracker-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.5rem 0.25rem !important;
      text-align: center !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .tracker-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    ::ng-deep .tracker-table .p-datatable-tbody > tr > td {
      padding: 0.4rem 0.25rem !important;
      font-size: 11px !important;
      text-align: center !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .tracker-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .day-col {
      width: 30px;
    }
    .name-col {
      text-align: left !important;
      width: 180px;
      padding-left: 0.75rem !important;
    }
    .total-col {
      font-weight: 700;
      background: #f8fafc;
      width: 60px;
    }
    .dark .total-col {
      background: #1e293b;
    }

    .filter-card {
      border-radius: 0.75rem;
      border: 1px solid #e2e8f0;
      background: white;
    }
    .dark .filter-card {
      background: #1e293b;
      border-color: #334155;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Daysheet Tracker</span>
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
              <i class="pi pi-th-large text-blue-600 text-xl"></i>
              <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
           </div>
           <p class="text-sm text-slate-500">Daysheet Tracker</p>
        </div>
        <div class="text-right">
           <div class="text-sm font-bold text-slate-600 dark:text-slate-300">Today You Worked <span class="text-blue-600">00:00 Hrs.</span></div>
           <div class="flex items-center gap-2 mt-2 justify-end">
              <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
              <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
           </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-card grid grid-cols-1 md:grid-cols-4 gap-0 mb-8 overflow-hidden shadow-sm">
        <div class="p-4 border-r border-slate-100 dark:border-slate-800">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Month</label>
          <p-dropdown [options]="months" [(ngModel)]="selectedMonth" styleClass="w-full border-none p-0" appendTo="body"></p-dropdown>
        </div>
        <div class="p-4 border-r border-slate-100 dark:border-slate-800">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Year</label>
          <p-dropdown [options]="years" [(ngModel)]="selectedYear" styleClass="w-full border-none p-0" placeholder="Select Year" appendTo="body"></p-dropdown>
        </div>
        <div class="p-4 border-r border-slate-100 dark:border-slate-800">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Task Type</label>
          <p-dropdown [options]="['All', 'Billable', 'Non-Billable']" [(ngModel)]="taskType" styleClass="w-full border-none p-0" appendTo="body"></p-dropdown>
        </div>
        <div class="p-4 flex items-center justify-center gap-3">
          <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
          <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-success p-button-outlined"></button>
        </div>
      </div>

      <!-- Info Note -->
      <div class="mb-4 text-[11px] text-slate-500 italic">
        Note: &lt;HH:MM&gt; in following table stands for Hours and Minutes
      </div>

      <!-- Data Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm">
        <p-table [value]="rows()" styleClass="tracker-table" [scrollable]="true" scrollHeight="600px" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th class="name-col">Resource Name</th>
              <th *ngFor="let d of days" class="day-col">{{ d }}</th>
              <th class="total-col">Total</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td>{{ i + 1 }}</td>
              <td class="name-col font-semibold text-blue-600">{{ row.name }}</td>
              <td *ngFor="let d of days" class="day-col" [ngClass]="{'text-slate-300': !row['d'+d]}">
                {{ row['d'+d] | minToHm }}
              </td>
              <td class="total-col font-bold text-slate-900">{{ row.totalMinutes | minToHm }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td [attr.colspan]="days.length + 3" class="py-20 text-center text-slate-400 italic">
                No record(s) found for the selected criteria.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DaysheetTrackerReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly months = [
    { label: 'January', value: 1 }, { label: 'February', value: 2 },
    { label: 'March', value: 3 }, { label: 'April', value: 4 },
    { label: 'May', value: 5 }, { label: 'June', value: 6 },
    { label: 'July', value: 7 }, { label: 'August', value: 8 },
    { label: 'September', value: 9 }, { label: 'October', value: 10 },
    { label: 'November', value: 11 }, { label: 'December', value: 12 }
  ]
  readonly years = [2023, 2024, 2025, 2026, 2027]
  readonly days = Array.from({ length: 31 }, (_, i) => i + 1)

  selectedMonth = new Date().getMonth() + 1
  selectedYear = new Date().getFullYear()
  taskType = 'All'

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    const params = { month: this.selectedMonth.toString(), year: this.selectedYear.toString() }
    this.http.get<any[]>('/api/v1/insights/daysheet-tracker', { params })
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
