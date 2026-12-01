import { DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TabViewModule } from 'primeng/tabview'
import { TableModule } from 'primeng/table'
import { TimeTrackerService } from '../../core/time-tracker/time-tracker.service'

type ClientPick = { id: string; legalName: string }
type TimeLogRow = {
  id: string
  startAt: string
  endAt?: string | null
  minutes: number
  billable: boolean
  note?: string | null
}

@Component({
  selector: 'app-time-tracker-page',
  standalone: true,
  imports: [DatePipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TabViewModule, TableModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Task</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-stopwatch text-slate-500 dark:text-slate-400"></span>
            <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Time Tracker</div>
          </div>
        </div>
        <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-arrow-left" label="Back" (click)="router.navigateByUrl('/app/dashboard')"></button>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <p-tabView>
        <p-tabPanel header="Plan your day">
          <div class="text-sm text-slate-600 dark:text-slate-300">
            Record hrs for unplanned work or any consultation you are doing for any client.
          </div>

          <div class="mt-4 grid grid-cols-12 gap-3 items-center">
            <div class="col-span-3">
              <p-dropdown
                class="block"
                styleClass="w-full"
                [options]="clients()"
                [(ngModel)]="planClientId"
                optionLabel="legalName"
                optionValue="id"
                placeholder="Choose a customer..."
                [filter]="true"
                filterBy="legalName"
                appendTo="body"
              ></p-dropdown>
            </div>
            <div class="col-span-6">
              <input pInputText class="w-full" [(ngModel)]="planNote" placeholder="Describe the work you are doing for selected customer" />
            </div>
            <div class="col-span-1 text-right app-mono text-lg text-slate-700 dark:text-slate-200">
              {{ timer.timerLabel() }}
            </div>
            <div class="col-span-2">
              <button
                pButton
                type="button"
                class="p-button-sm w-full"
                [label]="timer.isRunning() ? 'STOP' : 'START'"
                (click)="timer.isRunning() ? stopAndSave('PLAN') : start('PLAN')"
              ></button>
            </div>
          </div>
        </p-tabPanel>

        <p-tabPanel header="Add quick consulting hrs (Ad-hoc)">
          <div class="text-sm text-slate-600 dark:text-slate-300">
            Maintain record of the hrs you spent on daily basis but which goes unmonitored.
          </div>

          <div class="mt-4 grid grid-cols-12 gap-3 items-center">
            <div class="col-span-4">
              <input pInputText class="w-full" [(ngModel)]="adhocType" placeholder="Work type i.e. Training, Research, Office work, etc." />
            </div>
            <div class="col-span-6">
              <input pInputText class="w-full" [(ngModel)]="adhocNote" placeholder="Describe the work in detail" />
            </div>
            <div class="col-span-1 text-right app-mono text-lg text-slate-700 dark:text-slate-200">
              {{ timer.timerLabel() }}
            </div>
            <div class="col-span-2">
              <button
                pButton
                type="button"
                class="p-button-sm w-full"
                [label]="timer.isRunning() ? 'STOP' : 'START'"
                (click)="timer.isRunning() ? stopAndSave('ADHOC') : start('ADHOC')"
              ></button>
            </div>
          </div>
        </p-tabPanel>

        <p-tabPanel header="Create quick task(s)">
          <div class="text-sm text-slate-600 dark:text-slate-300">
            Create a task quickly and assign it, then track time against it.
          </div>
          <div class="mt-4 flex items-center gap-2">
            <button pButton type="button" class="p-button-sm" icon="pi pi-plus" label="Create Manual Task" (click)="router.navigateByUrl('/app/tasks/new')"></button>
            <button pButton type="button" class="p-button-sm p-button-secondary" label="Go to Taskboard" (click)="router.navigateByUrl('/app/taskboard')"></button>
          </div>
        </p-tabPanel>
      </p-tabView>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="grid grid-cols-12 gap-3 items-center">
        <div class="col-span-3">
          <input pInputText type="date" class="w-full" [(ngModel)]="from" (change)="reloadLogs()" />
        </div>
        <div class="col-span-3">
          <input pInputText type="date" class="w-full" [(ngModel)]="to" (change)="reloadLogs()" />
        </div>
        <div class="col-span-6 flex items-center justify-end">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-refresh" label="Refresh" (click)="reloadLogs()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <p-table [value]="logs()" [loading]="loading()" styleClass="p-datatable-sm" dataKey="id">
        <ng-template pTemplate="header">
          <tr>
            <th style="width: 18%">Start</th>
            <th style="width: 18%">End</th>
            <th style="width: 10%">Mins</th>
            <th style="width: 12%">Billable</th>
            <th style="width: 42%">Note</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row>
          <tr>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.startAt | date: 'dd-MMM HH:mm' }}</td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.endAt ? (row.endAt | date: 'dd-MMM HH:mm') : '—' }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.minutes }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.billable ? 'Yes' : 'No' }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.note || '—' }}</td>
          </tr>
        </ng-template>
        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="5">
              <div class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No work activity logged so far!</div>
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimeTrackerPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  readonly timer = inject(TimeTrackerService)

  readonly clients = signal<ClientPick[]>([])

  planClientId: string | null = null
  planNote = ''

  adhocType = ''
  adhocNote = ''

  from = ''
  to = ''

  readonly loading = signal(false)
  readonly logs = signal<TimeLogRow[]>([])

  private activeMode: 'PLAN' | 'ADHOC' | null = null

  constructor() {
    this.http
      .get<{ items: ClientPick[] }>('/api/v1/clients', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed())
      .subscribe((res) => this.clients.set(res.items ?? []))

    this.reloadLogs()
  }

  start(mode: 'PLAN' | 'ADHOC') {
    this.activeMode = mode
    this.timer.reset()
    this.timer.start()
  }

  stopAndSave(mode: 'PLAN' | 'ADHOC') {
    if (!this.timer.isRunning()) return
    if (this.activeMode !== mode) return
    const startAt = this.timer.getStartAtIso()
    const endAt = new Date().toISOString()
    this.timer.stop()

    if (!startAt) {
      this.timer.reset()
      return
    }

    const note =
      mode === 'PLAN'
        ? `${this.clients().find((c) => c.id === this.planClientId)?.legalName ?? 'Customer'}: ${this.planNote}`.trim()
        : `${this.adhocType}: ${this.adhocNote}`.trim()

    this.http
      .post('/api/v1/time/logs', {
        startAt,
        endAt,
        billable: mode === 'PLAN',
        note: note || undefined,
      })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: () => {
          this.timer.reset()
          this.activeMode = null
          this.reloadLogs()
        },
        error: () => {
          this.timer.reset()
          this.activeMode = null
          this.reloadLogs()
        },
      })
  }

  reloadLogs() {
    this.loading.set(true)
    this.http
      .get<{ items: TimeLogRow[] }>('/api/v1/time/my', {
        params: {
          from: this.from || '',
          to: this.to || '',
          page: '1',
          pageSize: '100',
        },
      })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => {
          this.logs.set(res.items ?? [])
          this.loading.set(false)
        },
        error: () => this.loading.set(false),
      })
  }
}

