import { DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type TimeLogRow = {
  id: string
  startAt: string
  endAt?: string | null
  minutes: number
  billable: boolean
  note?: string | null
  task?: { id: string; title: string } | null
}

@Component({
  selector: 'app-time-page',
  standalone: true,
  imports: [DatePipe, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div>
        <div class="text-xs text-slate-500 dark:text-slate-400">Productivity</div>
        <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Time</div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <p-table [value]="rows()" [loading]="loading()" styleClass="p-datatable-sm" dataKey="id">
        <ng-template pTemplate="header">
          <tr>
            <th style="width: 40%">Task</th>
            <th style="width: 18%">Start</th>
            <th style="width: 18%">End</th>
            <th style="width: 12%">Minutes</th>
            <th style="width: 12%">Billable</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row>
          <tr>
            <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.task?.title || '—' }}</td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.startAt | date: 'dd-MMM HH:mm' }}</td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">{{ row.endAt ? (row.endAt | date: 'dd-MMM HH:mm') : '—' }}</td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300 text-right">{{ row.minutes }}</td>
            <td>
              <p-tag [value]="row.billable ? 'Yes' : 'No'" [severity]="row.billable ? 'success' : 'info'"></p-tag>
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimePageComponent {
  private readonly http = inject(HttpClient)

  readonly loading = signal(false)
  readonly rows = signal<TimeLogRow[]>([])

  constructor() {
    this.loading.set(true)
    this.http
      .get<{ items: TimeLogRow[] }>('/api/v1/time/my', { params: { page: '1', pageSize: '100' } })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => {
          this.rows.set(res.items)
          this.loading.set(false)
        },
        error: () => this.loading.set(false),
      })
  }
}
