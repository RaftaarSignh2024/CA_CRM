import { DatePipe, NgFor, NgIf, DecimalPipe, NgClass } from '@angular/common'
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
  selector: 'app-productive-hours-report-page',
  standalone: true,
  imports: [NgClass, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule, MinToHmPipe],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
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

    ::ng-deep .productive-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .productive-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    ::ng-deep .productive-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 12px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .productive-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .efficiency-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
      font-weight: 700;
      font-size: 11px;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Productive Hours Report</span>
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
               <i class="pi pi-chart-line text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
            </div>
            <p class="text-sm text-slate-500">Productive Hours Report</p>
         </div>
         <div class="flex items-center gap-2">
            <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
            <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
         </div>
      </div>

      <!-- Filters -->
      <div class="filter-card grid grid-cols-1 md:grid-cols-3 gap-0 mb-8 overflow-hidden shadow-sm">
        <div class="p-4 border-r border-slate-100 dark:border-slate-800 col-span-2">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Report period</label>
          <div class="flex items-center gap-2">
             <p-calendar [(ngModel)]="rangeDates[0]" placeholder="From Date" styleClass="w-full" inputStyleClass="border-none p-0 h-auto" appendTo="body"></p-calendar>
             <span class="text-slate-300">-</span>
             <p-calendar [(ngModel)]="rangeDates[1]" placeholder="To Date" styleClass="w-full" inputStyleClass="border-none p-0 h-auto" appendTo="body"></p-calendar>
          </div>
        </div>
        <div class="p-4 flex items-center justify-center gap-3 bg-slate-50/50 dark:bg-slate-800/30">
          <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
          <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-outlined p-button-info"></button>
        </div>
      </div>

      <!-- Data Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm">
        <p-table [value]="rows()" styleClass="productive-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th style="text-align: left !important; width: 300px">Resource Name</th>
              <th>Total Hours Logged</th>
              <th>Productive Hours (Billable)</th>
              <th>Non-Productive Hours</th>
              <th>Efficiency Ratio (%)</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td>{{ i + 1 }}</td>
              <td style="text-align: left !important" class="font-semibold text-slate-700 dark:text-slate-200">{{ row.name }}</td>
              <td class="font-bold">{{ row.total | minToHm }}</td>
              <td class="text-emerald-600 font-bold">{{ row.productive | minToHm }}</td>
              <td class="text-slate-400">{{ row.nonProductive | minToHm }}</td>
              <td>
                <span class="efficiency-badge" [ngClass]="{
                  'bg-emerald-100 text-emerald-700': row.efficiency >= 80,
                  'bg-amber-100 text-amber-700': row.efficiency >= 50 && row.efficiency < 80,
                  'bg-red-100 text-red-700': row.efficiency < 50
                }">
                  {{ row.efficiency }}%
                </span>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="6" class="py-20 text-center text-slate-400 italic">No Data Found!!!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductiveHoursReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  rangeDates: Date[] = [new Date(new Date().setDate(new Date().getDate() - 30)), new Date()]
  
  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    const params = {
      from: this.rangeDates[0]?.toISOString(),
      to: this.rangeDates[1]?.toISOString()
    }
    this.http.get<any[]>('/api/v1/insights/productive-hours', { params })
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
