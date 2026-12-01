import { DatePipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { FormsModule } from '@angular/forms'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { TabViewModule } from 'primeng/tabview'
import { TagModule } from 'primeng/tag'

type TaskInsightCard = { key: string; label: string; percent: number; count: number }
type TaskInsightsResponse = {
  cards: TaskInsightCard[]
  tables: {
    closedOverHours: Array<{
      id: string
      customer: string
      resource: string
      reviewer: string
      dueDate: string | null
      hrsAssigned: number
      hrsSpent: number
      deficiency: number
      taskProgress: string
      feesAgreed: string
      amountBilled: string
    }>
  }
}

type RevenueResponse = {
  financialYear: string | null
  workcategory: Array<{ workcategory: string; wip: number; overdue: number; completed: number; total: number; withoutFees: number }>
  users: Array<{ userName: string; wip: number; overdue: number; completed: number; total: number; withoutFees: number }>
  companies: Array<{
    companyId: string
    companyName: string
    billing: string
    paymentReceived: string
    tdsDeduction: string
    waivedOff: string
    outstanding: string
  }>
  billingMethod: { taskBasedBills: string; nonTaskBills: string }
}

@Component({
  selector: 'app-insights-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, FormsModule, ButtonModule, DropdownModule, TabViewModule, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <span class="pi pi-info-circle text-slate-500 dark:text-slate-400"></span>
            <div class="font-medium">Insights of your business (Measurable key points)</div>
          </div>
          <div class="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Actionable Insight(s)</div>
        </div>
        <div class="flex items-center gap-2">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-refresh" label="Refresh" (click)="reloadAll()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <div class="px-1 pt-2">
        <div class="border-b border-slate-200/70 dark:border-slate-700/60"></div>
      </div>
      <p-tabView styleClass="app-insights-tabs">
        <p-tabPanel header="Task Insights">
          <div *ngIf="taskError()" class="px-1 py-2 text-sm text-red-700 dark:text-red-300">{{ taskError() }}</div>
          <div class="grid grid-cols-12 gap-4" *ngIf="taskData() as td">
            <div class="col-span-3 px-4 py-4" *ngFor="let c of td.cards">
              <div class="flex items-center justify-center">
                <div class="relative h-44 w-44">
                  <svg viewBox="0 0 120 120" class="h-44 w-44">
                    <g>
                      <line
                        *ngFor="let a of tickAngles"
                        x1="60"
                        y1="6"
                        x2="60"
                        y2="10"
                        stroke="rgba(148,163,184,0.35)"
                        stroke-width="2"
                        [attr.transform]="'rotate(' + a + ' 60 60)'"
                      ></line>
                    </g>
                    <circle cx="60" cy="60" r="46" stroke="rgba(148,163,184,0.35)" stroke-width="10" fill="none"></circle>
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      [attr.stroke]="ringColor(c.key)"
                      stroke-width="10"
                      fill="none"
                      stroke-linecap="round"
                      [attr.stroke-dasharray]="dash(safePct(c.percent))"
                      stroke-dashoffset="72"
                      transform="rotate(-90 60 60)"
                    ></circle>
                    <circle cx="60" cy="14" r="5" [attr.fill]="ringColor(c.key)"></circle>
                  </svg>
                  <div class="absolute inset-0 grid place-items-center">
                    <div class="text-lg font-semibold text-slate-900 dark:text-slate-100">{{ safePct(c.percent) }}%</div>
                  </div>
                </div>
              </div>
              <div class="mt-3 text-sm text-slate-700 dark:text-slate-200 text-center">{{ cardText(c) }}</div>
              <div class="mt-3 flex items-center justify-center">
                <button pButton type="button" class="p-button-sm p-button-secondary" label="Click to view" (click)="scrollToTable()"></button>
              </div>
            </div>
          </div>

          <div class="mt-6 app-card px-3 py-2" id="task-table" *ngIf="taskData() as td">
            <div class="flex items-center justify-between px-1 py-2">
              <div class="app-title">TASK(s) CLOSED IN OVER HRS SPENT ({{ td.tables.closedOverHours.length }})</div>
              <div class="flex items-center gap-2">
                <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Export" (click)="exportClosedOverHours()"></button>
              </div>
            </div>
            <p-table [value]="td.tables.closedOverHours" styleClass="p-datatable-sm" dataKey="id">
              <ng-template pTemplate="header">
                <tr>
                  <th style="width: 4%">#</th>
                  <th style="width: 18%">Customer</th>
                  <th style="width: 12%">Resource/Team</th>
                  <th style="width: 12%">Reviewer Assigned</th>
                  <th style="width: 10%">Due date</th>
                  <th style="width: 10%">Hrs. Assigned</th>
                  <th style="width: 10%">Hrs. Spent</th>
                  <th style="width: 10%">Deficiency</th>
                  <th style="width: 14%">Task Progress</th>
                </tr>
              </ng-template>
              <ng-template pTemplate="body" let-row let-i="rowIndex">
                <tr>
                  <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ i + 1 }}</td>
                  <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.customer }}</td>
                  <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.resource }}</td>
                  <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.reviewer }}</td>
                  <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ row.dueDate ? (row.dueDate | date: 'dd-MMM' ) : '—' }}</td>
                  <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.hrsAssigned }}</td>
                  <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.hrsSpent }}</td>
                  <td class="app-mono text-xs text-red-700 dark:text-red-300 text-right">{{ row.deficiency }}</td>
                  <td><p-tag [value]="row.taskProgress" severity="info"></p-tag></td>
                </tr>
              </ng-template>
            </p-table>
          </div>
        </p-tabPanel>

        <p-tabPanel header="Revenue Analysis">
          <div *ngIf="revError()" class="px-1 py-2 text-sm text-red-700 dark:text-red-300">{{ revError() }}</div>
          <div class="grid grid-cols-12 gap-4" *ngIf="revData() as rd">
            <div class="col-span-6 app-card px-3 py-2">
              <div class="flex items-center justify-between px-1 py-2">
                <div class="text-base font-medium text-slate-700 dark:text-slate-200">Workcategory / Task wise Revenue Analysis</div>
                <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Export" (click)="exportRevenue('workcategory')"></button>
              </div>
              <div class="border-b border-slate-200/70 dark:border-slate-700/60 mb-3"></div>
              <p-table [value]="rd.workcategory" styleClass="p-datatable-sm">
                <ng-template pTemplate="header">
                  <tr>
                    <th>Workcategory</th>
                    <th>WIP</th>
                    <th>Overdue</th>
                    <th>Completed</th>
                    <th>Total</th>
                    <th>Without Fees</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-row>
                  <tr>
                    <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.workcategory }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.wip }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.overdue }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.completed }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.total }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.withoutFees }}</td>
                  </tr>
                </ng-template>
              </p-table>
            </div>

            <div class="col-span-6 app-card px-3 py-2">
              <div class="flex items-center justify-between px-1 py-2">
                <div class="text-base font-medium text-slate-700 dark:text-slate-200">User / Task wise Revenue Analysis</div>
                <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Export" (click)="exportRevenue('users')"></button>
              </div>
              <div class="border-b border-slate-200/70 dark:border-slate-700/60 mb-3"></div>
              <p-table [value]="rd.users" styleClass="p-datatable-sm">
                <ng-template pTemplate="header">
                  <tr>
                    <th>User</th>
                    <th>WIP</th>
                    <th>Overdue</th>
                    <th>Completed</th>
                    <th>Total</th>
                    <th>Without Fees</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-row>
                  <tr>
                    <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.userName }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.wip }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.overdue }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.completed }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.total }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.withoutFees }}</td>
                  </tr>
                </ng-template>
              </p-table>
            </div>

            <div class="col-span-7 app-card px-3 py-2">
              <div class="flex items-center justify-between px-1 py-2">
                <div class="text-base font-medium text-slate-700 dark:text-slate-200">Billing company wise Revenue Analysis</div>
                <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Export" (click)="exportRevenue('companies')"></button>
              </div>
              <div class="border-b border-slate-200/70 dark:border-slate-700/60 mb-3"></div>
              <p-table [value]="rd.companies" styleClass="p-datatable-sm" dataKey="companyId">
                <ng-template pTemplate="header">
                  <tr>
                    <th style="width: 30%">Company</th>
                    <th style="width: 14%">Billing</th>
                    <th style="width: 14%">Payment received</th>
                    <th style="width: 14%">TDS</th>
                    <th style="width: 14%">Waived off</th>
                    <th style="width: 14%">Outstanding</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-row>
                  <tr>
                    <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.companyName }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.billing }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.paymentReceived }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.tdsDeduction }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.waivedOff }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.outstanding }}</td>
                  </tr>
                </ng-template>
              </p-table>
            </div>

            <div class="col-span-5 app-card px-4 py-4">
              <div class="flex items-center justify-between">
                <div class="text-base font-medium text-slate-700 dark:text-slate-200">Billing Method Analysis</div>
                <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Export" (click)="exportRevenue('billingMethod')"></button>
              </div>
              <div class="border-b border-slate-200/70 dark:border-slate-700/60 mt-3"></div>
              <div class="mt-6 flex items-center justify-center">
                <div class="relative h-60 w-60">
                  <div class="absolute inset-0 rounded-full" [style.background]="pieBg(rd.billingMethod.taskBasedBills, rd.billingMethod.nonTaskBills)"></div>
                  <div class="absolute inset-0 grid place-items-center">
                    <div class="text-lg text-slate-500 dark:text-slate-400">Billing Method</div>
                  </div>
                  <div class="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-red-500 text-white text-xs">
                    Task based bill(s): {{ rd.billingMethod.taskBasedBills }}
                  </div>
                  <div class="absolute -bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded bg-sky-500 text-white text-xs">
                    Non-task bill(s): {{ rd.billingMethod.nonTaskBills }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </p-tabPanel>
      </p-tabView>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InsightsPageComponent {
  private readonly http = inject(HttpClient)
  readonly taskData = signal<TaskInsightsResponse | null>(null)
  readonly revData = signal<RevenueResponse | null>(null)
  readonly taskError = signal<string | null>(null)
  readonly revError = signal<string | null>(null)
  readonly tickAngles = Array.from({ length: 60 }, (_, i) => i * 6)

  constructor() {
    this.reloadAll()
  }

  reloadAll() {
    this.taskError.set(null)
    this.revError.set(null)
    this.http
      .get<TaskInsightsResponse>('/api/v1/insights/task')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => this.taskData.set(res),
        error: (e) => {
          const m = e?.error?.message
          const msg = typeof m === 'string' ? m : Array.isArray(m) ? String(m[0] ?? 'Failed to load task insights') : 'Failed to load task insights'
          this.taskError.set(msg)
          this.taskData.set(null)
        },
      })

    this.http
      .get<RevenueResponse>('/api/v1/insights/revenue')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => this.revData.set(res),
        error: (e) => {
          const m = e?.error?.message
          const msg = typeof m === 'string' ? m : Array.isArray(m) ? String(m[0] ?? 'Failed to load revenue analysis') : 'Failed to load revenue analysis'
          this.revError.set(msg)
          this.revData.set(null)
        },
      })
  }

  dash(pct: number) {
    const r = 46
    const c = 2 * Math.PI * r
    const progress = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0))
    return `${(c * progress) / 100} ${c}`
  }

  safePct(pct: number) {
    const n = typeof pct === 'number' ? pct : Number(pct as any)
    return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0
  }

  cardText(c: TaskInsightCard) {
    const label = c.label || ''
    const count = Number.isFinite(c.count) ? c.count : 0
    if (count <= 0) return label
    if (label.startsWith('Out of')) return label.replace('Out of', `Out of ${count}`)
    if (label.includes('Task(s)')) return `${count} ${label}`
    return `${count} ${label}`
  }

  ringColor(key: string) {
    if (key === 'overtime_running') return '#fb7185'
    if (key === 'overbudget') return '#ef4444'
    if (key === 'unbilled_finished') return '#f59e0b'
    return '#0ea5e9'
  }

  scrollToTable() {
    const el = document.getElementById('task-table')
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  exportClosedOverHours() {
    const rows = this.taskData()?.tables.closedOverHours ?? []
    const header = ['Customer', 'Resource', 'Reviewer', 'Due date', 'Hrs assigned', 'Hrs spent', 'Deficiency', 'Task progress']
    const lines = rows.map((r) => [r.customer, r.resource, r.reviewer, r.dueDate ?? '', r.hrsAssigned, r.hrsSpent, r.deficiency, r.taskProgress])
    this.downloadCsv('task_closed_over_hrs.csv', [header, ...lines])
  }

  exportRevenue(kind: 'workcategory' | 'users' | 'companies' | 'billingMethod') {
    const rd = this.revData()
    if (!rd) return
    if (kind === 'billingMethod') {
      this.downloadCsv('billing_method.csv', [
        ['Task based bill(s)', 'Non-task bill(s)'],
        [rd.billingMethod.taskBasedBills, rd.billingMethod.nonTaskBills],
      ])
      return
    }
    const rows = (rd as any)[kind] as Array<Record<string, unknown>>
    if (!rows?.length) return
    const header = Object.keys(rows[0])
    const lines = rows.map((r) => header.map((h) => r[h] ?? ''))
    this.downloadCsv(`${kind}.csv`, [header, ...lines])
  }

  private downloadCsv(filename: string, rows: Array<Array<unknown>>) {
    const csv = rows
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  pieBg(a: string, b: string) {
    const av = Math.max(0, Number(a) || 0)
    const bv = Math.max(0, Number(b) || 0)
    const total = Math.max(1, av + bv)
    const aPct = Math.round((av / total) * 100)
    return `conic-gradient(#ef4444 0 ${aPct}%, #0ea5e9 ${aPct}% 100%)`
  }
}
