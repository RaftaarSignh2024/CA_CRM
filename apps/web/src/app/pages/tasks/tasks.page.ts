import { DatePipe, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type TaskRow = {
  id: string
  title: string
  status: string
  priority: string
  dueDate?: string | null
  periodLabel?: string | null
  client: { id: string; legalName: string }
  assignee?: { id: string; name: string } | null
  reviewer?: { id: string; name: string } | null
  updatedAt: string
}

@Component({
  selector: 'app-tasks-page',
  standalone: true,
  imports: [NgIf, DatePipe, FormsModule, ButtonModule, InputTextModule, DropdownModule, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Workflow</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Tasks</div>
        </div>

        <div class="flex items-center gap-2">
          <span class="pi pi-search text-slate-500 dark:text-slate-400"></span>
          <input pInputText type="text" [(ngModel)]="q" placeholder="Search tasks / clients" class="w-[260px]" />
          <p-dropdown
            [options]="statusOptions"
            [(ngModel)]="status"
            optionLabel="label"
            optionValue="value"
            placeholder="Status"
            styleClass="w-[180px]"
          ></p-dropdown>
          <button pButton type="button" icon="pi pi-refresh" class="p-button-text" (click)="reload()"></button>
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
      >
        <ng-template pTemplate="header">
          <tr>
            <th style="width: 38%">Task</th>
            <th style="width: 22%">Client</th>
            <th style="width: 12%">Due</th>
            <th style="width: 14%">Status</th>
            <th style="width: 14%">Assignee</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row>
          <tr>
            <td>
              <div class="min-w-0">
                <div class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.title }}</div>
                <div class="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span class="app-mono">{{ row.priority }}</span>
                  <span *ngIf="row.periodLabel" class="app-mono">• {{ row.periodLabel }}</span>
                </div>
              </div>
            </td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.client.legalName }}</td>
            <td class="app-mono text-xs text-slate-600 dark:text-slate-300">
              {{ row.dueDate ? (row.dueDate | date: 'dd-MMM') : '—' }}
            </td>
            <td><p-tag [value]="row.status" severity="info"></p-tag></td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.assignee?.name || '—' }}</td>
          </tr>
        </ng-template>

        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="5">
              <div class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No tasks found.</div>
            </td>
          </tr>
        </ng-template>
      </p-table>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TasksPageComponent {
  private readonly http = inject(HttpClient)

  q = ''
  status: string | null = null

  readonly statusOptions = [
    { label: 'All', value: null },
    { label: 'Draft', value: 'DRAFT' },
    { label: 'Assigned', value: 'ASSIGNED' },
    { label: 'In Progress', value: 'IN_PROGRESS' },
    { label: 'Pending Client', value: 'PENDING_CLIENT' },
    { label: 'Under Review', value: 'UNDER_REVIEW' },
    { label: 'Completed', value: 'COMPLETED' },
    { label: 'Closed', value: 'CLOSED' },
  ]

  readonly page = signal(1)
  readonly pageSize = signal(25)
  readonly total = signal(0)
  readonly items = signal<TaskRow[]>([])
  readonly loading = signal(false)

  constructor() {
    this.reload()
  }

  onLazyLoad(event: TableLazyLoadEvent) {
    const first = event.first ?? 0
    const rows = event.rows ?? this.pageSize()
    this.pageSize.set(rows)
    this.page.set(Math.floor(first / rows) + 1)
    this.reload()
  }

  reload() {
    this.loading.set(true)
    this.http
      .get<{ total: number; items: TaskRow[] }>('/api/v1/tasks', {
        params: {
          q: this.q || '',
          status: this.status ?? '',
          page: String(this.page()),
          pageSize: String(this.pageSize()),
        },
      })
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (res) => {
          this.total.set(res.total)
          this.items.set(res.items)
          this.loading.set(false)
        },
        error: () => this.loading.set(false),
      })
  }
}
