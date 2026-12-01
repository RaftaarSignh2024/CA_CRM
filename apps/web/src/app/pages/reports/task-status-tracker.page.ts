import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit, computed } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { CalendarModule } from 'primeng/calendar'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-task-status-tracker-report-page',
  standalone: true,
  imports: [FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }
    .legend-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.75rem;
      border: 1px solid #e2e8f0;
      margin-bottom: 1.5rem;
    }
    .dark .legend-table {
      border-color: #334155;
    }
    .legend-table td {
      border: 1px solid #e2e8f0;
      padding: 0.4rem 0.75rem;
    }
    .dark .legend-table td {
      border-color: #334155;
    }
    .legend-label {
      font-weight: 700;
      color: #1e293b;
      width: 80px;
      background: #f8fafc;
    }
    .dark .legend-label {
      color: #f1f5f9;
      background: #1e293b;
    }
    ::ng-deep .status-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #475569 !important;
      font-size: 0.65rem !important;
      text-transform: uppercase !important;
      padding: 0.5rem !important;
      text-align: center !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .status-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }
    ::ng-deep .status-table .p-datatable-tbody > tr > td {
      padding: 0.5rem !important;
      font-size: 0.75rem !important;
      text-align: center !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .status-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }
    .total-row td {
      font-weight: 700;
      background: #f8fafc;
    }
    .dark .total-row td {
      background: #1e293b;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs & Actions -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Task Status Tracker</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Help" class="p-button-sm p-button-outlined p-button-secondary"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-text p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Main Header -->
      <div class="mb-8">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Task Status Tracker</h1>
            <p class="text-sm text-slate-500 mt-1">Real-time resource allocation and task status distribution matrix.</p>
          </div>
          <div class="flex items-center gap-3">
             <button pButton icon="pi pi-download" label="Export Data" class="p-button-sm p-button-info"></button>
             <a href="javascript:void(0)" class="text-xs text-blue-600 font-bold hover:underline">COUNTS VIEW</a>
          </div>
        </div>
      </div>

      <div class="app-card p-6">
        <!-- Filter Bar -->
        <div class="grid grid-cols-1 md:grid-cols-7 gap-3 mb-8">
          <p-dropdown [options]="filterByOptions" [(ngModel)]="filterBy" placeholder="-Filter By-" styleClass="w-full p-inputtext-sm" appendTo="body"></p-dropdown>
          <input pInputText class="p-inputtext-sm w-full" [(ngModel)]="filterValue" placeholder="Search..." />
          <p-dropdown [options]="statusOptions" [(ngModel)]="selectedStatus" placeholder="Select Status" styleClass="w-full p-inputtext-sm" appendTo="body"></p-dropdown>
          <p-calendar [(ngModel)]="fromDate" placeholder="From Due Date" styleClass="w-full p-inputtext-sm" appendTo="body"></p-calendar>
          <p-calendar [(ngModel)]="toDate" placeholder="To Due Date" styleClass="w-full p-inputtext-sm" appendTo="body"></p-calendar>
          <p-dropdown [options]="allOptions" [(ngModel)]="selectedAll" placeholder="-All-" styleClass="w-full p-inputtext-sm" appendTo="body"></p-dropdown>
          <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info w-full" (click)="loadData()"></button>
        </div>

        <!-- Legend Table -->
        <div class="bg-slate-50 dark:bg-slate-900/40 p-4 rounded-xl border border-slate-100 dark:border-slate-800 mb-8">
          <div class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Status Legend Key</div>
          <table class="legend-table mb-0">
            <tbody>
              <tr>
                <td class="legend-label">P/C</td><td>Pending From Client Side</td>
                <td class="legend-label">P/S</td><td>Details Received but Work Not Started</td>
                <td class="legend-label">WIP</td><td>Work In progress</td>
              </tr>
              <tr>
                <td class="legend-label">T/RW</td><td>Task Under Review</td>
                <td class="legend-label">P/SR</td><td>Pending Sr. Review</td>
                <td class="legend-label">SR/CL</td><td>Sr. Review Complete</td>
              </tr>
              <tr>
                <td class="legend-label">T/CL</td><td>Task Complete</td>
                <td class="legend-label">BILLED</td><td>Task Billed</td>
                <td class="legend-label">B/PN</td><td>Payment Pending</td>
              </tr>
              <tr>
                <td class="legend-label">B/REC</td><td>Payment Received</td>
                <td class="legend-label">T/CLOSED</td><td>Task Closed</td>
                <td colspan="2" class="bg-slate-50 dark:bg-slate-900/40"></td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Data Table -->
        <p-table [value]="rows()" styleClass="status-table modern-table shadow-sm border border-slate-100 dark:border-slate-800 rounded-lg" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th style="text-align: left !important; width: 200px">Resource Name</th>
              <th class="bg-blue-50/50 dark:bg-blue-900/20">Total Tasks</th>
              <th>P/C</th>
              <th>P/S</th>
              <th>WIP</th>
              <th>T/RW</th>
              <th>P/SR</th>
              <th>SR/CL</th>
              <th>T/CL</th>
              <th>BILLED</th>
              <th>B/PN</th>
              <th>B/REC</th>
              <th>T/CLOSED</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
              <td>{{ i + 1 }}</td>
              <td style="text-align: left !important" class="font-semibold">{{ row.name }}</td>
              <td class="font-bold bg-blue-50/20 dark:bg-blue-900/10">{{ row.total }}</td>
              <td>{{ row.pc }}</td>
              <td>{{ row.ps }}</td>
              <td>{{ row.wip }}</td>
              <td>{{ row.trw }}</td>
              <td>{{ row.psr }}</td>
              <td>{{ row.srcl }}</td>
              <td>{{ row.tcl }}</td>
              <td>{{ row.billed }}</td>
              <td>{{ row.bpn }}</td>
              <td>{{ row.brec }}</td>
              <td>{{ row.tclosed }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="footer">
            <tr class="total-row bg-slate-100/50 dark:bg-slate-800/50">
              <td colspan="2" class="text-right uppercase tracking-tighter">Aggregated Totals</td>
              <td>{{ totals().total }}</td>
              <td>{{ totals().pc }}</td>
              <td>{{ totals().ps }}</td>
              <td>{{ totals().wip }}</td>
              <td>{{ totals().trw }}</td>
              <td>{{ totals().psr }}</td>
              <td>{{ totals().srcl }}</td>
              <td>{{ totals().tcl }}</td>
              <td>{{ totals().billed }}</td>
              <td>{{ totals().bpn }}</td>
              <td>{{ totals().brec }}</td>
              <td>{{ totals().tclosed }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="14" class="text-center py-10 text-slate-400">No resource data available.</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskStatusTrackerReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filterBy = null
  filterValue = ''
  selectedStatus = null
  fromDate = null
  toDate = null
  selectedAll = null

  readonly filterByOptions = ['Customer', 'Category', 'Resource']
  readonly statusOptions = ['Active', 'Closed', 'On Hold']
  readonly allOptions = ['All Team', 'My Team', 'Individual']

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  readonly totals = computed(() => {
    const data = this.rows()
    return data.reduce((acc, row) => {
      acc.total += row.total || 0
      acc.pc += row.pc || 0
      acc.ps += row.ps || 0
      acc.wip += row.wip || 0
      acc.trw += row.trw || 0
      acc.psr += row.psr || 0
      acc.srcl += row.srcl || 0
      acc.tcl += row.tcl || 0
      acc.billed += row.billed || 0
      acc.bpn += row.bpn || 0
      acc.brec += row.brec || 0
      acc.tclosed += row.tclosed || 0
      return acc
    }, { total: 0, pc: 0, ps: 0, wip: 0, trw: 0, psr: 0, srcl: 0, tcl: 0, billed: 0, bpn: 0, brec: 0, tclosed: 0 })
  })

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/insights/status-tracker')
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
