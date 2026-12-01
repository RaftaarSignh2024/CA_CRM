import { NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { TagModule } from 'primeng/tag'

type TaskRow = {
  id: string
  title: string
  status: string
  priority: string
  client: { id: string; legalName: string }
}

const columns = [
  { key: 'ASSIGNED', label: 'Assigned' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'PENDING_CLIENT', label: 'Pending client' },
  { key: 'UNDER_REVIEW', label: 'Under review' },
  { key: 'COMPLETED', label: 'Completed' },
] as const

@Component({
  selector: 'app-taskboard-page',
  standalone: true,
  imports: [NgIf, NgFor, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div>
        <div class="text-xs text-slate-500 dark:text-slate-400">Workflow</div>
        <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Taskboard</div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-5 gap-3" *ngIf="tasks() as t">
      <div class="app-card px-3 py-3" *ngFor="let col of boardColumns()">
        <div class="flex items-center justify-between">
          <div class="text-sm font-semibold text-slate-900 dark:text-slate-100">{{ col.label }}</div>
          <div class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ col.items.length }}</div>
        </div>
        <div class="mt-3 space-y-2">
          <div class="rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/40 px-3 py-2" *ngFor="let row of col.items">
            <div class="text-sm text-slate-900 dark:text-slate-100 line-clamp-2">{{ row.title }}</div>
            <div class="mt-1 flex items-center justify-between gap-2">
              <div class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ row.client.legalName }}</div>
              <p-tag [value]="row.priority" severity="info"></p-tag>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskboardPageComponent {
  private readonly http = inject(HttpClient)
  readonly tasks = signal<TaskRow[] | null>(null)

  readonly boardColumns = computed(() => {
    const list = this.tasks() ?? []
    return columns.map((c) => ({
      key: c.key,
      label: c.label,
      items: list.filter((t) => t.status === c.key),
    }))
  })

  constructor() {
    this.http
      .get<{ items: TaskRow[] }>('/api/v1/tasks', { params: { page: '1', pageSize: '500' } })
      .pipe(takeUntilDestroyed())
      .subscribe((res) => this.tasks.set(res.items))
  }
}
