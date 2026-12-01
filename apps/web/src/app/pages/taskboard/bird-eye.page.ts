import { DatePipe, NgClass, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal, ChangeDetectorRef, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { SplitButtonModule } from 'primeng/splitbutton'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'
import { MenuItem } from 'primeng/api'
import { Router } from '@angular/router'
import { catchError, finalize, of } from 'rxjs'

type SummaryRow = { id: string; name: string; wip: number; overdue: number; closed: number; total: number }
type TaskRow = {
  id: string
  title: string
  priority: string
  status: string
  dueDate?: string | null
  client: { id: string; legalName: string }
  service?: { id: string; name: string } | null
  minutesSpent: number
}

type SimpleOption = { label: string; value: string | null }
type ServicePick = { id: string; name: string }

@Component({
  selector: 'app-taskboard-bird-eye-page',
  standalone: true,
  imports: [
    NgIf,
    NgClass,
    DatePipe,
    FormsModule,
    ButtonModule,
    CheckboxModule,
    DialogModule,
    DropdownModule,
    InputTextModule,
    SplitButtonModule,
    TableModule,
    TagModule,
  ],
  template: `
    <div class="flex justify-end items-center gap-3 mb-2">
       <div class="flex items-center gap-1.5">
         <p-checkbox [binary]="true"></p-checkbox>
         <span class="text-[10px] font-bold text-slate-500 whitespace-nowrap">Make this page default</span>
       </div>
       <button pButton type="button" class="p-button-sm p-button-danger h-8 font-bold px-4 text-[10px] uppercase shrink-0 !h-8" label="Learn"></button>
    </div>

    <div class="flex items-center gap-4 py-3 border-b border-slate-200 dark:border-slate-800 mb-6 bg-white dark:bg-slate-900 shadow-sm rounded-t-lg -mx-4 px-4 overflow-x-auto no-scrollbar flex-nowrap">
      <!-- Left: Title & Apply Filter Link -->
      <div class="flex items-center gap-4 shrink-0">
        <div class="flex items-center gap-2">
          <span class="pi pi-bars text-slate-500"></span>
          <h1 class="text-lg font-bold text-slate-800 dark:text-slate-100 m-0">Taskboard</h1>
        </div>
        
        <button type="button" class="text-sm font-bold text-slate-700 dark:text-slate-300 hover:underline flex items-center gap-1 shrink-0 ml-2" (click)="toggleFilters()">
          <span class="pi pi-filter"></span>
          Apply Filter(s)
        </button>
      </div>

      <!-- Right: Action Utility Buttons -->
      <div class="flex items-center gap-1.5 ml-auto shrink-0 pr-2">
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary h-8 px-3 text-[10px] font-bold uppercase border-slate-300 whitespace-nowrap !h-8" label="Client Work Reminder"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary h-8 px-3 text-[10px] font-bold uppercase border-slate-300 whitespace-nowrap !h-8" label="RESOURCE LOAD ANALYSIS"></button>
        <button pButton type="button" class="p-button-sm p-button-outlined p-button-secondary h-8 px-3 text-[10px] font-bold uppercase border-slate-300 whitespace-nowrap !h-8" label="Use DSC"></button>
        
        <p-splitButton label="+ New Task" class="h-8" buttonStyleClass="p-button-sm p-button-outlined p-button-secondary font-bold text-[10px] uppercase border-slate-300 !h-8 !bg-transparent" [model]="newTaskMenu" appendTo="body" (onClick)="onManualTask()"></p-splitButton>
        <p-splitButton label="Export" icon="pi pi-download" class="h-8" buttonStyleClass="p-button-sm p-button-outlined p-button-secondary font-bold text-[10px] uppercase border-slate-300 !h-8 !bg-transparent" [model]="exportMenu" appendTo="body" (onClick)="exportAll()"></p-splitButton>

      </div>
    </div>

    <!-- Collapsible Advanced Filters (toggle on Apply Filter(s) click) -->
    <div *ngIf="showFilters()" class="app-card mb-4 p-4 border border-slate-200 shadow-sm">
      <!-- Row 1 -->
      <div class="flex flex-wrap gap-2 mb-2">
        <p-dropdown [options]="dummyOptions" placeholder="Filter by Resource" styleClass="h-8 text-xs" appendTo="body"></p-dropdown>
        <p-dropdown [options]="serviceOptions()" [(ngModel)]="serviceId" placeholder="Filter by Workcategory" styleClass="h-8 text-xs" appendTo="body" (onChange)="reloadAll()"></p-dropdown>
        <p-dropdown [options]="dummyOptions" placeholder="Filter by Customer" styleClass="h-8 text-xs" appendTo="body"></p-dropdown>
        <p-dropdown [options]="dueMonthOptions()" [(ngModel)]="dueMonth" placeholder="Filter by Due Month" styleClass="h-8 text-xs" appendTo="body" (onChange)="reloadAll()"></p-dropdown>
        <p-dropdown [options]="statusOptions" [(ngModel)]="status" placeholder="Filter by Status" styleClass="h-8 text-xs" appendTo="body" (onChange)="reloadAll()"></p-dropdown>
        <p-dropdown [options]="dummyOptions" placeholder="Filter by Company" styleClass="h-8 text-xs" appendTo="body"></p-dropdown>
      </div>
      <!-- Row 2 -->
      <div class="flex flex-wrap gap-2">
        <p-dropdown [options]="dummyOptions" placeholder="Filter by review status" styleClass="h-8 text-xs" appendTo="body"></p-dropdown>
        <p-dropdown [options]="dummyOptions" placeholder="Filter by reviewer" styleClass="h-8 text-xs" appendTo="body"></p-dropdown>
        <p-dropdown [options]="priorityOptions" [(ngModel)]="priority" placeholder="Filter by Task Priority" styleClass="h-8 text-xs" appendTo="body" (onChange)="reloadAll()"></p-dropdown>
      </div>
    </div>

    <!-- Secondary Filter Bar -->
    <div class="app-card mb-4 p-3 flex flex-wrap items-center gap-4 border border-slate-200 shadow-sm">
      <div class="flex items-center gap-2">
        <p-checkbox [(ngModel)]="includePlannedInWip" [binary]="true" (onChange)="reloadAll()"></p-checkbox>
        <span class="text-[10px] font-black uppercase text-slate-600">Include all planned task(s) in WIP</span>
      </div>
      <div class="flex items-center gap-2">
        <p-checkbox [(ngModel)]="excludeClosed" [binary]="true" (onChange)="reloadAll()"></p-checkbox>
        <span class="text-[10px] font-black uppercase text-slate-600">Exclude closed task</span>
      </div>
      <p-dropdown [options]="periodOptions()" [(ngModel)]="periodLabel" placeholder="Tax/Work period" styleClass="w-48 h-8 text-xs" (onChange)="reloadAll()"></p-dropdown>
      <div class="relative w-40">
        <input pInputText class="w-full h-8 pl-3 text-xs" [(ngModel)]="taskIdQ" placeholder="Search Task Id" (keydown.enter)="reloadAll()" />
      </div>
      <div class="ml-auto flex items-center gap-3">
        <button type="button" class="text-[10px] font-bold text-slate-600 hover:underline uppercase border-b-2 border-slate-800 pb-0.5" (click)="reloadAll()">Recently Worked Task(s)</button>
        <button type="button" class="text-[10px] font-bold text-slate-600 hover:underline uppercase border-b-2 border-slate-800 pb-0.5" (click)="resetFilters()">Reset Filter</button>
      </div>
    </div>

    <!-- Summary & Tasks Cards -->
    <div class="grid grid-cols-12 gap-4 pb-20 items-start">

      <!-- Left Column: Summary -->
      <div class="col-span-12 lg:col-span-4 app-card overflow-hidden border border-slate-200">

        <!-- Split header row: Dropdown left | "Task(s)" dark blue right -->
        <div class="flex border-b border-slate-200 dark:border-slate-800" style="min-height: 38px;">
          <div class="flex-1 border-r border-slate-200 dark:border-slate-800 px-3 flex items-center">
            <p-dropdown
              [options]="viewOptions"
              [(ngModel)]="view"
              optionLabel="label"
              optionValue="value"
              appendTo="body"
              styleClass="w-full border-none bg-transparent font-black text-xs p-0">
            </p-dropdown>
          </div>
          <div class="bg-[#003a5d] text-white flex items-center justify-center text-[11px] font-black uppercase tracking-widest px-4 shrink-0" style="min-width: 140px;">
            Task(s)
          </div>
        </div>

        <!-- Summary table -->
        <p-table [value]="summary()" [loading]="loadingSummary()" styleClass="p-datatable-sm p-datatable-gridlines" dataKey="id">
          <ng-template pTemplate="header">
            <tr>
              <th class="!bg-[#004b7d] !text-white !border-blue-900 text-[10px] font-black uppercase py-2 px-3"></th>
              <th style="width: 48px" class="!bg-[#004b7d] !text-white !border-blue-900 text-[10px] font-black uppercase py-2 text-center">WIP</th>
              <th style="width: 60px" class="!bg-[#004b7d] !text-white !border-blue-900 text-[10px] font-black uppercase py-2 text-center">Overdue</th>
              <th style="width: 52px" class="!bg-[#004b7d] !text-white !border-blue-900 text-[10px] font-black uppercase py-2 text-center">Closed</th>
              <th style="width: 48px" class="!bg-[#004b7d] !text-white !border-blue-900 text-[10px] font-black uppercase py-2 text-center">Total</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr (click)="selectService(row.id)" class="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100" [ngClass]="selectedServiceId() === row.id ? 'bg-blue-50 dark:bg-blue-900/10' : ''">
              <td class="text-[11px] font-semibold text-slate-700 dark:text-slate-300 px-3 py-2">{{ row.name }}</td>
              <td class="text-[11px] text-slate-600 text-center py-2">{{ row.wip }}</td>
              <td class="text-[11px] text-red-600 font-bold text-center py-2">{{ row.overdue }}</td>
              <td class="text-[11px] text-slate-600 text-center py-2">{{ row.closed }}</td>
              <td class="text-[11px] text-slate-900 dark:text-slate-100 font-black text-center py-2">{{ row.total }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5" class="py-8 text-center text-[11px] italic text-slate-400">No Tasks Found!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <!-- Right Column: Tasks -->
      <div class="col-span-12 lg:col-span-8 app-card overflow-hidden border border-slate-200">

        <!-- Row 1: Priority legend -->
        <div class="px-4 py-2 border-b border-slate-100 flex items-center gap-4">
          <span class="flex items-center gap-1 text-[11px] font-bold text-slate-600">
            <span class="inline-block w-3 h-3 rounded-sm bg-red-500"></span>Urgent
          </span>
          <span class="flex items-center gap-1 text-[11px] font-bold text-slate-600">
            <span class="inline-block w-3 h-3 rounded-sm bg-amber-400"></span>High
          </span>
          <span class="flex items-center gap-1 text-[11px] font-bold text-slate-600">
            <span class="inline-block w-3 h-3 rounded-sm bg-blue-500"></span>Medium
          </span>
          <span class="flex items-center gap-1 text-[11px] font-bold text-slate-600">
            <span class="inline-block w-3 h-3 rounded-sm bg-green-500"></span>Low
          </span>
        </div>

        <!-- Row 2: Showing count + search -->
        <div class="px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-4">
          <div class="flex items-center gap-2 text-[11px] text-slate-600 font-semibold whitespace-nowrap">
            Showing <span class="font-black text-slate-900 dark:text-slate-100 mx-1">All {{ tasksTotal() }} Task(s)</span> of
            <p-checkbox [binary]="true" styleClass="ml-1"></p-checkbox>
          </div>
          <div class="relative w-60">
            <span class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></span>
            <input pInputText class="w-full h-8 pl-9 pr-8 text-xs border-slate-200 rounded" [(ngModel)]="customerQ" placeholder="Search Customer..." (input)="reloadTasks()" />
            <span *ngIf="customerQ" class="pi pi-times absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs cursor-pointer" (click)="customerQ=''; reloadTasks()"></span>
          </div>
        </div>

        <!-- Task table -->
        <p-table [value]="tasks()" [loading]="loadingTasks()" styleClass="p-datatable-sm" dataKey="id">
          <ng-template pTemplate="header">
            <tr>
              <th style="min-width: 220px" class="!bg-slate-100 dark:!bg-slate-800 py-2 px-4 text-[10px] font-black uppercase text-slate-400"></th>
              <th style="width: 90px"  class="!bg-slate-100 dark:!bg-slate-800 py-2 px-3 text-[10px] font-black uppercase text-slate-500 text-center">Priority</th>
              <th style="width: 90px"  class="!bg-slate-100 dark:!bg-slate-800 py-2 px-3 text-[10px] font-black uppercase text-slate-500 text-center">Status</th>
              <th style="width: 110px" class="!bg-slate-100 dark:!bg-slate-800 py-2 px-3 text-[10px] font-black uppercase text-slate-500 text-center">Due date</th>
              <th style="width: 110px" class="!bg-slate-100 dark:!bg-slate-800 py-2 px-3 text-[10px] font-black uppercase text-slate-500 text-center">Progress</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr class="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border-b border-slate-100 last:border-none">
              <td class="px-4 py-3">
                <div class="text-[12px] font-bold text-slate-800 dark:text-slate-100 leading-snug truncate">{{ row.title }}</div>
                <div class="text-[10px] text-slate-400 uppercase mt-0.5 tracking-tight">{{ row.client?.legalName }}</div>
              </td>
              <td class="px-3 text-center">
                <span class="pi pi-flag-fill text-[10px]" [ngClass]="getPriorityColorClass(row.priority)"></span>
                <span class="text-[10px] font-bold uppercase ml-1">{{ row.priority }}</span>
              </td>
              <td class="px-3 text-center">
                <p-tag [value]="row.status" [severity]="getStatusSeverity(row.status)" styleClass="text-[9px] px-2 font-black uppercase"></p-tag>
              </td>
              <td class="px-3 text-[11px] font-semibold text-center">
                {{ row.dueDate ? (row.dueDate | date:'dd-MMM') : '—' }}
              </td>
              <td class="px-4">
                <div class="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                  <div class="bg-blue-600 h-full rounded-full transition-all" [style.width.%]="getProgress(row.status)"></div>
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5" class="py-10 text-center text-[12px] font-black uppercase tracking-widest text-slate-400">
                No Tasks Available!!!
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  styles: [`
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    :host ::ng-deep .p-dropdown .p-dropdown-label { padding: 0 0.5rem !important; font-size: 11px !important; font-weight: 700 !important; }
    :host ::ng-deep .p-button.p-button-sm { padding: 0 0.5rem !important; }
    :host ::ng-deep .p-splitbutton .p-button:first-child { border-right: 0; }
    :host ::ng-deep .p-splitbutton .p-button.p-button-outlined { background-color: transparent !important; color: #64748b !important; }
    :host ::ng-deep .p-splitbutton .p-button.p-button-outlined:hover { background-color: rgba(100, 116, 139, 0.1) !important; }
    :host ::ng-deep .p-datatable.p-datatable-sm .p-datatable-tbody > tr > td { padding: 0.5rem 1rem !important; }
    .app-card { @apply border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-900 shadow-sm; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskboardBirdEyePageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  private readonly router = inject(Router)
  private readonly cdr = inject(ChangeDetectorRef)

  view: 'WORKCATEGORY' = 'WORKCATEGORY'
  readonly viewOptions = [{ label: 'Workcategory View', value: 'WORKCATEGORY' }]

  includePlannedInWip = true
  excludeClosed = false
  periodLabel: string | null = null
  taskIdQ = ''
  customerQ = ''
  serviceId: string = 'ALL'
  status: string = 'ALL'
  priority: string = 'ALL'
  dueMonth: string | null = null

  readonly showFilters = signal(false)
  readonly dummyOptions: SimpleOption[] = [{ label: 'Select...', value: null }]

  readonly loadingSummary = signal(false)
  readonly summary = signal<SummaryRow[]>([])
  readonly selectedServiceId = signal<string | null>(null)

  readonly loadingTasks = signal(false)
  readonly tasks = signal<TaskRow[]>([])
  readonly tasksTotal = signal(0)

  readonly services = signal<ServicePick[]>([])
  serviceOptions(): SimpleOption[] {
    return [
      { label: 'Filter by Workcategory', value: 'ALL' },
      { label: 'Uncategorized', value: 'uncategorized' },
      ...this.services().map((s) => ({ label: s.name, value: s.id })),
    ]
  }

  readonly statusOptions: SimpleOption[] = [
    { label: 'Filter by Status', value: 'ALL' },
    { label: 'Draft', value: 'DRAFT' },
    { label: 'Assigned', value: 'ASSIGNED' },
    { label: 'In progress', value: 'IN_PROGRESS' },
    { label: 'Pending client', value: 'PENDING_CLIENT' },
    { label: 'Under review', value: 'UNDER_REVIEW' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Closed', value: 'CLOSED' },
  ]

  readonly priorityOptions: SimpleOption[] = [
    { label: 'Filter by Priority', value: 'ALL' },
    { label: 'Urgent', value: 'URGENT' },
    { label: 'High', value: 'HIGH' },
    { label: 'Medium', value: 'MEDIUM' },
    { label: 'Low', value: 'LOW' },
  ]

  dueMonthOptions(): SimpleOption[] {
    const now = new Date()
    const out: SimpleOption[] = [{ label: 'Filter by Due Month', value: null }]
    for (let i = 0; i < 12; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const label = d.toLocaleString('en-US', { month: 'short' }) + ` ${y}`
      out.push({ label, value: `${y}-${m}` })
    }
    return out
  }

  readonly periodOptions = signal<SimpleOption[]>([{ label: 'All Periods', value: null }])

  readonly newTaskMenu: MenuItem[] = [
    { label: 'Manual task', icon: 'pi pi-pencil', command: () => this.onManualTask() },
    { label: 'Bulk import', icon: 'pi pi-upload', command: () => this.router.navigateByUrl('/app/import/tasks') },
    { label: 'Workflow task', icon: 'pi pi-sitemap', command: () => this.router.navigateByUrl('/app/workflow') },
  ]

  readonly exportMenu: MenuItem[] = [
    { label: 'Export all', icon: 'pi pi-file-excel', command: () => this.exportAll() },
    { label: 'Configure export', icon: 'pi pi-cog', command: () => this.openExportColumns() },
  ]

  openExportColumns() {
    this.exportAll();
  }


  constructor() {}


  ngOnInit() {
    this.http
      .get<{ items: ServicePick[] }>('/api/v1/catalog/services', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed())
      .subscribe((res) => {
        this.services.set(res.items ?? [])
        this.cdr.markForCheck()
      })

    this.http
      .get<string[]>('/api/v1/taskboard/periods')
      .pipe(takeUntilDestroyed())
      .subscribe((rows) => {
        this.periodOptions.set([{ label: 'All Periods', value: null }, ...rows.map((p) => ({ label: p, value: p }))])
        this.cdr.markForCheck()
      })

    this.reloadAll()
  }

  resetFilters() {
    this.includePlannedInWip = true
    this.excludeClosed = false
    this.periodLabel = null
    this.taskIdQ = ''
    this.customerQ = ''
    this.selectedServiceId.set(null)
    this.serviceId = 'ALL'
    this.status = 'ALL'
    this.priority = 'ALL'
    this.dueMonth = null
    this.reloadAll()
  }

  toggleFilters() {
    this.showFilters.set(!this.showFilters())
    this.cdr.markForCheck()
  }

  reloadAll() {
    if (this.serviceId && this.serviceId !== 'ALL') this.selectedServiceId.set(this.serviceId)
    else this.selectedServiceId.set(null)
    this.reloadSummary()
  }

  reloadSummary() {
    this.loadingSummary.set(true)
    this.cdr.markForCheck()
    
    this.http
      .get<{ items: SummaryRow[] }>('/api/v1/taskboard/bird-eye/summary', {
        params: {
          includePlannedInWip: this.includePlannedInWip ? '1' : '0',
          periodLabel: this.periodLabel ?? '',
          taskIdQ: this.taskIdQ || '',
          customerQ: this.customerQ || '',
          status: this.status || '',
          priority: this.priority || '',
          dueMonth: this.dueMonth ?? '',
        },
      })
      .pipe(
        catchError(() => of({ items: [] })),
        finalize(() => {
          this.loadingSummary.set(false)
          this.cdr.markForCheck()
        })
      )
      .subscribe((res) => {
        this.summary.set(res.items ?? [])
        if (!this.selectedServiceId() && res.items?.[0]?.id) {
          this.selectService(res.items[0].id)
        } else {
          this.reloadTasks()
        }
      })
  }

  selectService(id: string) {
    this.selectedServiceId.set(id)
    this.serviceId = id
    this.reloadTasks()
  }

  reloadTasks() {
    this.loadingTasks.set(true)
    this.cdr.markForCheck()

    this.http
      .get<{ total: number; items: TaskRow[] }>('/api/v1/taskboard/bird-eye/tasks', {
        params: {
          serviceId: this.selectedServiceId() ?? '',
          includePlannedInWip: this.includePlannedInWip ? '1' : '0',
          excludeClosed: this.excludeClosed ? '1' : '0',
          periodLabel: this.periodLabel ?? '',
          taskIdQ: this.taskIdQ || '',
          customerQ: this.customerQ || '',
          status: this.status || '',
          priority: this.priority || '',
          dueMonth: this.dueMonth ?? '',
          page: '1',
          pageSize: '200',
        },
      })
      .pipe(
        catchError(() => of({ total: 0, items: [] })),
        finalize(() => {
          this.loadingTasks.set(false)
          this.cdr.markForCheck()
        })
      )
      .subscribe((res) => {
        this.tasksTotal.set(res.total ?? 0)
        this.tasks.set(res.items ?? [])
        this.cdr.markForCheck()
      })
  }

  exportAll() {
    const cols = new Set(['id','title','service','customer','priority','status','dueDate'])
    this.exportWithColumns(cols, 'all')
  }

  private exportWithColumns(cols: Set<string>, mode: 'all' | 'filtered') {
    this.cdr.markForCheck()
    const serviceId = this.selectedServiceId() ?? (this.serviceId && this.serviceId !== 'ALL' ? this.serviceId : '')
    this.http
      .get<{ total: number; items: any[] }>('/api/v1/taskboard/bird-eye/export', {
        params: {
          serviceId,
          includePlannedInWip: this.includePlannedInWip ? '1' : '0',
          excludeClosed: this.excludeClosed ? '1' : '0',
          periodLabel: this.periodLabel ?? '',
          taskIdQ: this.taskIdQ || '',
          customerQ: this.customerQ || '',
          status: this.status || '',
          priority: this.priority || '',
          dueMonth: this.dueMonth ?? '',
        },
      })
      .pipe(
        catchError(() => of({ total: 0, items: [] })),
        finalize(() => this.cdr.markForCheck())
      )
      .subscribe((res) => {
        if (res.items.length === 0) return
        const header = ['Task Id', 'Task', 'Customer', 'Status', 'Due Date']
        const csv = [header.join(','), ...res.items.map(r => [r.id, r.title, r.client?.legalName, r.status, r.dueDate].join(','))].join('\n')
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `tasks_${new Date().getTime()}.csv`
        a.click()
        URL.revokeObjectURL(url)
      })
  }

  onManualTask() {
    this.router.navigateByUrl('/app/tasks/new')
  }

  getPriorityColorClass(priority: string): string {
    switch (priority?.toUpperCase()) {
      case 'URGENT': return 'text-red-600'
      case 'HIGH': return 'text-amber-500'
      case 'MEDIUM': return 'text-blue-500'
      case 'LOW': return 'text-green-500'
      default: return 'text-slate-400'
    }
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warning' | 'danger' | undefined {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
      case 'CLOSED': return 'success'
      case 'IN_PROGRESS': return 'warning'
      case 'UNDER_REVIEW': return 'warning'
      default: return 'info'
    }
  }

  getProgress(status: string): number {
    switch (status?.toUpperCase()) {
      case 'CLOSED':
      case 'COMPLETED': return 100
      case 'UNDER_REVIEW': return 90
      case 'IN_PROGRESS': return 50
      case 'ASSIGNED': return 25
      default: return 10
    }
  }
}
