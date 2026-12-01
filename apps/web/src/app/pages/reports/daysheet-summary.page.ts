import { DatePipe, NgClass } from '@angular/common'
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

type ClientPick = { id: string; legalName: string }

@Component({
  selector: 'app-daysheet-summary-report-page',
  standalone: true,
  imports: [NgClass, DatePipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule, MinToHmPipe],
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

    ::ng-deep .summary-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .summary-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    ::ng-deep .summary-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 12px !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .summary-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Daysheet Summary</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Header -->
      <div class="mb-8">
         <div class="flex items-center gap-2 mb-1">
            <i class="pi pi-list text-blue-600 text-xl"></i>
            <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
         </div>
         <p class="text-sm text-slate-500">Daysheet Summary</p>
      </div>

      <!-- Filters -->
      <div class="filter-card grid grid-cols-1 md:grid-cols-4 gap-0 mb-8 overflow-hidden shadow-sm">
        <div class="p-4 border-r border-slate-100 dark:border-slate-800">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Report period</label>
          <div class="flex items-center gap-2">
             <p-calendar [(ngModel)]="rangeDates[0]" placeholder="From Date" styleClass="w-full" inputStyleClass="border-none p-0 h-auto" appendTo="body"></p-calendar>
             <span class="text-slate-300">-</span>
             <p-calendar [(ngModel)]="rangeDates[1]" placeholder="To Date" styleClass="w-full" inputStyleClass="border-none p-0 h-auto" appendTo="body"></p-calendar>
          </div>
        </div>
        <div class="p-4 border-r border-slate-100 dark:border-slate-800">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Task Priority</label>
          <p-dropdown [options]="['All', 'LOW', 'MEDIUM', 'HIGH', 'URGENT']" [(ngModel)]="priority" styleClass="w-full border-none p-0" appendTo="body"></p-dropdown>
        </div>
        <div class="p-4 border-r border-slate-100 dark:border-slate-800">
          <label class="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Customer</label>
          <p-dropdown 
            [options]="clients()" 
            [(ngModel)]="selectedClientId" 
            optionLabel="legalName" 
            optionValue="id" 
            placeholder="Choose Customer" 
            styleClass="w-full border-none p-0" 
            [filter]="true"
            appendTo="body"
          ></p-dropdown>
        </div>
        <div class="p-4 flex items-center justify-center gap-3 bg-slate-50/50 dark:bg-slate-800/30">
          <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
          <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-primary"></button>
        </div>
      </div>

      <!-- Table Toolbar -->
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2 text-xs text-slate-500">
           Show 
           <select class="rounded border-slate-200 p-1 dark:bg-slate-800 dark:border-slate-700">
              <option>50</option>
              <option>100</option>
           </select>
           entries
        </div>
        <div class="flex items-center gap-2">
           <label class="text-xs text-slate-500">Search:</label>
           <input pInputText class="p-inputtext-sm w-48 rounded-lg" placeholder="..." (input)="dt.filterGlobal($any($event.target).value, 'contains')">
        </div>
      </div>

      <!-- Data Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm">
        <p-table #dt [value]="rows()" styleClass="summary-table" [rows]="50" [paginator]="true" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th>Date</th>
              <th>Resource Name</th>
              <th>Task Type</th>
              <th>Task</th>
              <th>Customer</th>
              <th>Hrs. Spent</th>
              <th>Priority</th>
              <th>Remarks/Activity</th>
              <th>Additional Remarks</th>
              <th>Approve / Reject By</th>
              <th>Approve / Reject On</th>
              <th>Remark</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400">{{ i + 1 }}</td>
              <td class="font-medium">{{ row.date | date:'dd-MM-yyyy' }}</td>
              <td class="font-bold text-blue-600">{{ row.resourceName }}</td>
              <td>{{ row.type }}</td>
              <td>{{ row.taskTitle }}</td>
              <td>{{ row.customer }}</td>
              <td class="font-bold">{{ row.minutes | minToHm }}</td>
              <td>
                 <span class="px-2 py-0.5 rounded text-[10px] font-bold" 
                   [ngClass]="{
                     'bg-red-100 text-red-600': row.priority === 'HIGH' || row.priority === 'URGENT',
                     'bg-blue-100 text-blue-600': row.priority === 'MEDIUM',
                     'bg-slate-100 text-slate-600': row.priority === 'LOW' || row.priority === '—'
                   }">
                   {{ row.priority }}
                 </span>
              </td>
              <td class="max-w-xs truncate">{{ row.remarks }}</td>
              <td>{{ row.additionalRemarks }}</td>
              <td>{{ row.approvedBy }}</td>
              <td>{{ row.approvedOn | date:'dd-MM-yyyy' }}</td>
              <td>{{ row.approvalRemark }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="13" class="py-20 text-center">
                 <div class="text-slate-400 font-bold">No Records Found !!</div>
                 <div class="text-xs text-slate-300 mt-1 italic">Try adjusting your filters</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DaysheetSummaryReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  rangeDates: Date[] = [new Date(new Date().setDate(new Date().getDate() - 7)), new Date()]
  priority = 'All'
  selectedClientId = null

  readonly clients = signal<ClientPick[]>([])
  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.reloadClients()
    this.loadData()
  }

  reloadClients() {
    this.http
      .get<{ items: ClientPick[] }>('/api/v1/clients', { params: { page: '1', pageSize: '500' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.clients.set(res.items ?? []))
  }

  loadData() {
    this.loading.set(true)
    const params: any = {
      from: this.rangeDates[0]?.toISOString(),
      to: this.rangeDates[1]?.toISOString(),
      priority: this.priority
    }
    if (this.selectedClientId) params.clientId = this.selectedClientId

    this.http.get<any[]>('/api/v1/insights/daysheet-summary', { params })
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
