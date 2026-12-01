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
  selector: 'app-daysheet-report-page',
  standalone: true,
  imports: [FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule, MinToHmPipe],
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

    ::ng-deep .daysheet-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .daysheet-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    ::ng-deep .daysheet-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 12px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .daysheet-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .note-box {
      background: #f8fafc;
      border-left: 4px solid #64748b;
      padding: 1rem;
      font-size: 11px;
      color: #475569;
    }
    .dark .note-box {
      background: #1e293b;
      border-color: #334155;
      color: #94a3b8;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Daysheet</span>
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
               <i class="pi pi-calendar-plus text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
            </div>
            <p class="text-sm text-slate-500">Daysheet</p>
         </div>
         <div class="flex items-center gap-2">
            <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
            <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
         </div>
      </div>

      <!-- Filters -->
      <div class="filter-card grid grid-cols-1 md:grid-cols-3 gap-0 mb-8 overflow-hidden shadow-sm">
        <div class="p-4 border-r border-slate-100 dark:border-slate-800 col-span-2">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Period</label>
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

      <!-- Note -->
      <div class="note-box mb-6">
        <div class="font-bold text-slate-700 dark:text-slate-200 mb-1">Note:</div>
        <p>Click on "Total hrs.logged" or "Productive Hrs." column cell value to export the user wise daysheet details in excel.</p>
      </div>

      <!-- Data Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm">
        <p-table [value]="rows()" styleClass="daysheet-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th style="text-align: left !important; width: 200px">Resource Name</th>
              <th>Billable Task hrs</th>
              <th>Non Billable Task hrs</th>
              <th>Ad-HOC Task hrs</th>
              <th class="bg-blue-50/50 dark:bg-blue-900/10">Total hrs. logged</th>
              <th>Approval pending by Authority</th>
              <th>Hrs. Approved by Authority</th>
              <th>Hrs. Rejected by Authority</th>
              <th class="bg-emerald-50/50 dark:bg-emerald-900/10">Productive Hrs.</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td>{{ i + 1 }}</td>
              <td style="text-align: left !important" class="font-semibold">{{ row.name }}</td>
              <td>{{ row.billable | minToHm }}</td>
              <td>{{ row.nonBillable | minToHm }}</td>
              <td>{{ row.adhoc | minToHm }}</td>
              <td class="font-bold text-blue-600 underline cursor-pointer">{{ row.total | minToHm }}</td>
              <td>{{ row.pending | minToHm }}</td>
              <td class="text-emerald-600">{{ row.approved | minToHm }}</td>
              <td class="text-red-600">{{ row.rejected | minToHm }}</td>
              <td class="font-bold text-emerald-600 underline cursor-pointer">{{ row.productive | minToHm }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="10" class="py-10 text-center text-slate-400 italic">No Records Found!!!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DaysheetReportPageComponent implements OnInit {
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
    this.http.get<any[]>('/api/v1/insights/daysheet-report', { params })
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
