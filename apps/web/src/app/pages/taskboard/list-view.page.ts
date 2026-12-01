import { DatePipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { SplitButtonModule } from 'primeng/splitbutton'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'
import { MenuItem } from 'primeng/api'
import { catchError, finalize, of } from 'rxjs'
import { AuthStore } from '../../core/auth/auth.store'

type ServicePick = { id: string; code: string; name: string }
type TaskRow = {
  id: string
  title: string
  dueDate?: string | null
  priority: string
  status: string
  client: { id: string; legalName: string }
  service?: { id: string; name: string } | null
  assignee?: { id: string; name: string } | null
  reviewer?: { id: string; name: string } | null
}

type ListViewResponse = { total: number; items: TaskRow[]; meta: { dueThisWeekCount: number } }

@Component({
  selector: 'app-taskboard-list-view-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, FormsModule, ButtonModule, CheckboxModule, DialogModule, DropdownModule, InputTextModule, SplitButtonModule, TableModule, TagModule],
  template: `
    <div class="flex justify-end mb-2">
       <button pButton type="button" class="p-button-sm p-button-danger h-8 font-bold px-4 text-[10px] uppercase shrink-0 !h-8" icon="pi pi-graduation-cap" label="Learn"></button>
    </div>

    <div class="flex items-center justify-between gap-4 py-3 border-b border-slate-200 dark:border-slate-800 mb-6 bg-white dark:bg-slate-900 shadow-sm rounded-t-lg -mx-4 px-4 overflow-x-auto no-scrollbar flex-nowrap">
      <!-- Left: Title & Apply Filter -->
      <div class="flex items-center gap-4 shrink-0">
        <div class="flex items-center gap-2">
          <span class="pi pi-bars text-slate-500"></span>
          <h1 class="text-lg font-bold text-slate-800 dark:text-slate-100 m-0">Taskboard</h1>
        </div>
        
        <button pButton type="button" class="p-button-sm p-button-info h-7 px-4 text-[10px] font-bold uppercase !h-7" label="Apply Filter" (click)="reload()"></button>
      </div>

      <!-- Right: Action Utility Buttons -->
      <div class="flex items-center gap-1.5 shrink-0 pr-2">
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary h-7 px-3 text-[10px] font-bold uppercase border-slate-300 whitespace-nowrap !h-7" label="Client Work Reminder"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary h-7 px-3 text-[10px] font-bold uppercase border-slate-300 whitespace-nowrap !h-7" label="RESOURCE LOAD ANALYSIS"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary h-7 px-3 text-[10px] font-bold uppercase border-slate-300 whitespace-nowrap !h-7" label="Use DSC"></button>
        
        <p-splitButton label="+ New Task" class="h-7" buttonStyleClass="p-button-sm p-button-outlined p-button-secondary font-bold text-[10px] uppercase border-slate-300 !h-7 !bg-transparent" [model]="newTaskMenu" appendTo="body" (onClick)="router.navigateByUrl('/app/tasks/new')"></p-splitButton>
        <p-splitButton label="Export" icon="pi pi-download" class="h-7" buttonStyleClass="p-button-sm p-button-outlined p-button-secondary font-bold text-[10px] uppercase border-slate-300 !h-7 !bg-transparent" [model]="exportMenu" appendTo="body" (onClick)="exportAll()"></p-splitButton>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="grid grid-cols-12 gap-3 items-center">
        <div class="col-span-4 flex items-center gap-4">
          <div class="flex items-center gap-2">
            <p-checkbox [(ngModel)]="includePlannedInWip" [binary]="true" (onChange)="reload()"></p-checkbox>
            <div class="text-[10px] font-black uppercase text-slate-600">INCLUDE ALL PLANNED TASK(s) IN WIP</div>
          </div>
          <div class="flex items-center gap-2">
            <p-checkbox [(ngModel)]="excludeClosed" [binary]="true" (onChange)="reload()"></p-checkbox>
            <div class="text-[10px] font-black uppercase text-slate-600">EXCLUDE CLOSED TASK</div>
          </div>
        </div>

        <div class="col-span-2">
          <p-dropdown
            class="w-full"
            [options]="duePresetOptions"
            [(ngModel)]="duePreset"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
            (onChange)="reload()"
          ></p-dropdown>
        </div>

        <div class="col-span-2">
          <p-dropdown
            class="w-full"
            [options]="categoryOptions()"
            [(ngModel)]="serviceId"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
            (onChange)="reload()"
          ></p-dropdown>
        </div>

        <div class="col-span-2">
          <p-dropdown
            class="w-full"
            [options]="sortOptions"
            [(ngModel)]="sortBy"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
            (onChange)="reload()"
          ></p-dropdown>
        </div>

        <div class="col-span-2">
          <p-dropdown
            class="w-full"
            [options]="sortDirOptions"
            [(ngModel)]="sortDir"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
            (onChange)="reload()"
          ></p-dropdown>
        </div>

        <div class="col-span-3">
          <p-dropdown
            class="w-full"
            [options]="periodOptions()"
            [(ngModel)]="periodLabel"
            optionLabel="label"
            optionValue="value"
            placeholder="Tax/Work period"
            appendTo="body"
            (onChange)="reload()"
          ></p-dropdown>
        </div>

        <div class="col-span-3">
          <input pInputText class="w-full h-8 text-[11px]" [(ngModel)]="taskIdQ" placeholder="Search Task Id" (keydown.enter)="reload()" />
        </div>

        <div class="col-span-3 flex items-center justify-end">
          <button type="button" class="text-[10px] font-bold text-slate-600 hover:underline uppercase border-b-2 border-slate-800 pb-0.5" (click)="resetFilters()">Reset Filter</button>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-between">
        <div class="text-sm text-slate-700 dark:text-slate-200">
          <span class="pi pi-calendar mr-2"></span>Task(s) due this week : {{ dueThisWeekCount() }}
        </div>

        <div class="flex items-center gap-2">
          <p-dropdown
            [options]="bulkActionOptions"
            [(ngModel)]="bulkAction"
            optionLabel="label"
            optionValue="value"
            placeholder="-Bulk Action-"
            appendTo="body"
            styleClass="w-[220px]"
          ></p-dropdown>
          <button pButton type="button" class="p-button-sm p-button-secondary" label="Apply" (click)="applyBulk()" [disabled]="!selected().length || !bulkAction"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <p-table
        [value]="items()"
        [lazy]="true"
        [paginator]="true"
        [rows]="pageSize()"
        [totalRecords]="total()"
        [loading]="loading()"
        [rowsPerPageOptions]="[25, 50, 100]"
        (onLazyLoad)="onLazyLoad($event)"
        dataKey="id"
        styleClass="p-datatable-sm"
        [(selection)]="selectedRows"
      >
        <ng-template pTemplate="header">
          <tr>
            <th style="width: 3rem"><p-tableHeaderCheckbox></p-tableHeaderCheckbox></th>
            <th style="width: 20%">Task Title</th>
            <th style="width: 14%">Work Category</th>
            <th style="width: 14%">Customer</th>
            <th style="width: 10%">Due date</th>
            <th style="width: 10%">Assignee</th>
            <th style="width: 10%">Reviewer</th>
            <th style="width: 10%">Account Manager</th>
            <th style="width: 6%">Priority</th>
            <th style="width: 6%">Status</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row>
          <tr>
            <td><p-tableCheckbox [value]="row"></p-tableCheckbox></td>
            <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.title }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.service?.name || '—' }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.client.legalName }}</td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.dueDate ? (row.dueDate | date: 'dd-MMM') : '—' }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.assignee?.name || '—' }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.reviewer?.name || '—' }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">—</td>
            <td><p-tag [value]="row.priority" severity="info"></p-tag></td>
            <td><p-tag [value]="row.status" severity="info"></p-tag></td>
          </tr>
        </ng-template>
        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="9">
              <div class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No task(s) found!</div>
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <p-dialog [(visible)]="exportColumnsVisible" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: '520px' }">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Export</div>
      </ng-template>

      <div class="text-sm text-slate-600 dark:text-slate-300">Select the column(s) to export</div>

      <div class="mt-4 grid grid-cols-12 gap-3">
        <label class="col-span-12 md:col-span-6 flex items-center gap-2" *ngFor="let c of exportColumns">
          <p-checkbox [binary]="true" [ngModel]="selectedExportCols.has(c.key)" (onChange)="toggleExportCol(c.key, $event.checked)"></p-checkbox>
          <span class="text-sm text-slate-700 dark:text-slate-200">{{ c.label }}</span>
        </label>
      </div>

      <div *ngIf="exportError()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ exportError() }}</div>

      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="exportColumnsVisible = false" [disabled]="exportLoading()"></button>
        <button pButton type="button" class="p-button-sm" label="Export" (click)="exportSelected()" [disabled]="exportLoading() || selectedExportCols.size === 0"></button>
      </ng-template>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskboardListViewPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly auth = inject(AuthStore)

  includePlannedInWip = true
  excludeClosed = false
  duePreset: 'THIS_WEEK' | 'OVERDUE' | 'DUE_TODAY' | 'DUE_TOMORROW' | 'ALL' = 'THIS_WEEK'
  serviceId: string = 'ALL'
  periodLabel: string | null = null
  taskIdQ = ''

  sortBy: 'DUE_DATE' | 'PRIORITY' | 'UPDATED' = 'DUE_DATE'
  sortDir: 'ASC' | 'DESC' = 'DESC'

  readonly duePresetOptions = [
    { label: 'Due This Week', value: 'THIS_WEEK' },
    { label: 'Overdue', value: 'OVERDUE' },
    { label: 'Due Today', value: 'DUE_TODAY' },
    { label: 'Due Tomorrow', value: 'DUE_TOMORROW' },
    { label: 'All', value: 'ALL' },
  ]

  readonly sortOptions = [
    { label: '--Sort By--', value: 'DUE_DATE' },
    { label: 'Due date', value: 'DUE_DATE' },
    { label: 'Priority', value: 'PRIORITY' },
    { label: 'Updated', value: 'UPDATED' },
  ]

  readonly sortDirOptions = [
    { label: 'Descending', value: 'DESC' },
    { label: 'Ascending', value: 'ASC' },
  ]

  readonly services = signal<ServicePick[]>([])
  readonly periodOptions = signal<Array<{ label: string; value: string | null }>>([{ label: 'Tax/Work period', value: null }])

  readonly total = signal(0)
  readonly items = signal<TaskRow[]>([])
  readonly dueThisWeekCount = signal(0)
  readonly loading = signal(false)

  readonly page = signal(1)
  readonly pageSize = signal(25)

  selectedRows: TaskRow[] = []
  selected() {
    return this.selectedRows ?? []
  }

  bulkAction: string | null = null
  readonly bulkActionOptions = [
    { label: 'Assign to me', value: 'ASSIGN_ME' },
    { label: 'Mark In progress', value: 'STATUS_IN_PROGRESS' },
    { label: 'Mark Pending client', value: 'STATUS_PENDING_CLIENT' },
    { label: 'Mark Under review', value: 'STATUS_UNDER_REVIEW' },
    { label: 'Mark Completed', value: 'STATUS_COMPLETED' },
    { label: 'Mark Closed', value: 'STATUS_CLOSED' },
  ]

  readonly newTaskMenu: MenuItem[] = [
    { label: 'Manual task', command: () => this.router.navigateByUrl('/app/tasks/new') },
    { label: 'Bulk import', command: () => this.router.navigateByUrl('/app/import/tasks') },
    { label: 'Workflow task', command: () => this.router.navigateByUrl('/app/workflow') },
  ]

  readonly exportMenu: MenuItem[] = [
    { label: 'Export all', command: () => this.exportAll() },
    { label: 'Export filtered list', command: () => this.openExportColumns() },
  ]

  exportColumnsVisible = false
  readonly exportLoading = signal(false)
  readonly exportError = signal<string | null>(null)

  readonly exportColumns: Array<{ key: string; label: string }> = [
    { key: 'id', label: 'Task Id' },
    { key: 'title', label: 'Task Title' },
    { key: 'service', label: 'Work Category' },
    { key: 'customer', label: 'Customer' },
    { key: 'dueDate', label: 'Due date' },
    { key: 'assignee', label: 'Assignee' },
    { key: 'reviewer', label: 'Reviewer' },
    { key: 'priority', label: 'Priority' },
    { key: 'status', label: 'Status' },
  ]
  selectedExportCols = new Set(this.exportColumns.map((c) => c.key))

  constructor() {
    this.http
      .get<{ items: ServicePick[] }>('/api/v1/catalog/services', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed())
      .subscribe((res) => this.services.set(res.items ?? []))

    this.http
      .get<string[]>('/api/v1/taskboard/periods')
      .pipe(takeUntilDestroyed())
      .subscribe((rows) => this.periodOptions.set([{ label: 'Tax/Work period', value: null }, ...rows.map((p) => ({ label: p, value: p }))]))

    this.reload()
  }

  categoryOptions() {
    return [{ label: 'All Category(s)', value: 'ALL' }, ...this.services().map((s) => ({ label: s.name, value: s.id }))]
  }

  onLazyLoad(event: TableLazyLoadEvent) {
    const first = event.first ?? 0
    const rows = event.rows ?? this.pageSize()
    this.pageSize.set(rows)
    this.page.set(Math.floor(first / rows) + 1)
    this.reload()
  }

  resetFilters() {
    this.includePlannedInWip = true
    this.excludeClosed = false
    this.duePreset = 'THIS_WEEK'
    this.serviceId = 'ALL'
    this.sortBy = 'DUE_DATE'
    this.sortDir = 'DESC'
    this.periodLabel = null
    this.taskIdQ = ''
    this.selectedRows = []
    this.bulkAction = null
    this.page.set(1)
    this.reload()
  }

  reload() {
    this.loading.set(true)
    this.http
      .get<ListViewResponse>('/api/v1/taskboard/list-view', {
        params: {
          includePlannedInWip: this.includePlannedInWip ? '1' : '0',
          excludeClosed: this.excludeClosed ? '1' : '0',
          duePreset: this.duePreset,
          serviceId: this.serviceId,
          periodLabel: this.periodLabel ?? '',
          taskIdQ: this.taskIdQ || '',
          sortBy: this.sortBy,
          sortDir: this.sortDir,
          page: String(this.page()),
          pageSize: String(this.pageSize()),
        },
      })
      .pipe(
        catchError(() => of({ total: 0, items: [], meta: { dueThisWeekCount: 0 } })),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (res) => {
          this.total.set(res.total ?? 0)
          this.items.set(res.items ?? [])
          this.dueThisWeekCount.set(res.meta?.dueThisWeekCount ?? 0)
        }
      })
  }

  applyBulk() {
    const action = this.bulkAction
    if (!action) return
    const ids = this.selected().map((r) => r.id)
    if (!ids.length) return

    const payload: Record<string, unknown> = { ids }
    const me = this.auth.user()?.userId ?? null
    if (action === 'ASSIGN_ME') payload['assigneeId'] = me

    const statusMap: Record<string, string> = {
      STATUS_IN_PROGRESS: 'IN_PROGRESS',
      STATUS_PENDING_CLIENT: 'PENDING_CLIENT',
      STATUS_UNDER_REVIEW: 'UNDER_REVIEW',
      STATUS_COMPLETED: 'COMPLETED',
      STATUS_CLOSED: 'CLOSED',
    }
    if (action in statusMap) payload['status'] = statusMap[action]

    this.http
      .post('/api/v1/tasks/bulk', payload)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.bulkAction = null
        this.selectedRows = []
        this.reload()
      })
  }

  openExportColumns() {
    this.exportError.set(null)
    this.exportColumnsVisible = true
  }

  toggleExportCol(key: string, checked: boolean) {
    const next = new Set(this.selectedExportCols)
    if (checked) next.add(key)
    else next.delete(key)
    this.selectedExportCols = next
  }

  exportAll() {
    const defaultCols = new Set(this.exportColumns.map((c) => c.key))
    this.exportWithColumns(defaultCols, 'all')
  }

  exportSelected() {
    this.exportWithColumns(this.selectedExportCols, 'filtered')
  }

  private exportWithColumns(cols: Set<string>, mode: 'all' | 'filtered') {
    this.exportError.set(null)
    this.exportLoading.set(true)
    this.http
      .get<{ total: number; items: TaskRow[] }>('/api/v1/taskboard/list-view/export', {
        params: {
          includePlannedInWip: this.includePlannedInWip ? '1' : '0',
          excludeClosed: this.excludeClosed ? '1' : '0',
          duePreset: this.duePreset,
          serviceId: this.serviceId,
          periodLabel: this.periodLabel ?? '',
          taskIdQ: this.taskIdQ || '',
          sortBy: this.sortBy,
          sortDir: this.sortDir,
        },
      })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => {
          const rows = res.items ?? []
          const header = this.exportColumns.filter((c) => cols.has(c.key)).map((c) => c.label)
          const getCell = (r: any, key: string) => {
            if (key === 'customer') return r.client?.legalName ?? ''
            if (key === 'service') return r.service?.name ?? '—'
            if (key === 'assignee') return r.assignee?.name ?? ''
            if (key === 'reviewer') return r.reviewer?.name ?? ''
            if (key === 'dueDate') return r.dueDate ?? ''
            return r[key] ?? ''
          }
          const lines = rows.map((r) => this.exportColumns.filter((c) => cols.has(c.key)).map((c) => getCell(r, c.key)))
          const csv = [header, ...lines].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `taskboard_list_${mode}_${new Date().toISOString().slice(0, 10)}.csv`
          a.click()
          URL.revokeObjectURL(url)
          this.exportColumnsVisible = false
          this.exportLoading.set(false)
        },
        error: () => {
          this.exportError.set('Export failed')
          this.exportLoading.set(false)
        },
      })
  }

  noop() {}
}
