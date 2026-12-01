import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { TaskboardLearnDialogComponent } from './taskboard-learn-dialog.component'

type UserPick = { id: string; name: string }

type ScheduleRow = {
  datePlanned: string
  customer: string
  task: string
  activities: string
  instructions: string
}

@Component({
  selector: 'app-team-schedule-page',
  standalone: true,
  imports: [FormsModule, ButtonModule, DropdownModule, TableModule, TaskboardLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Task</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-bars text-slate-500 dark:text-slate-400"></span>
            <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Schedule</div>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" [(ngModel)]="makeDefault" />
            <span>Make this page default</span>
          </label>
          <button pButton type="button" class="p-button-sm p-button-secondary" label="Month View" (click)="router.navigateByUrl('/app/taskboard/schedule-month-view')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-plus" label="Add Schedule" (click)="router.navigateByUrl('/app/taskboard/create-schedule')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="grid grid-cols-12 gap-3 items-center">
        <div class="col-span-12 md:col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Resource</div>
          <p-dropdown
            class="w-full mt-1"
            [options]="resourceOptions()"
            [(ngModel)]="resourceId"
            optionLabel="label"
            optionValue="value"
            appendTo="body"
          ></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-6"></div>

        <div class="col-span-12 md:col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Date range</div>
          <div class="mt-1 flex items-center gap-2">
            <input
              class="w-full h-9 rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/40 px-3 text-sm"
              type="date"
              [(ngModel)]="fromDate"
              (change)="reload()"
            />
            <input
              class="w-full h-9 rounded-lg border border-slate-200/70 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/40 px-3 text-sm"
              type="date"
              [(ngModel)]="toDate"
              (change)="reload()"
            />
          </div>
        </div>
      </div>

      <div class="mt-4">
        <p-table [value]="items()" [loading]="loading()" styleClass="p-datatable-sm" dataKey="datePlanned">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 18%">Date(s) Planned</th>
              <th style="width: 18%">Customer</th>
              <th style="width: 10%">Task</th>
              <th style="width: 16%">Activities</th>
              <th style="width: 20%">Instructions</th>
              <th style="width: 10%">Action</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.datePlanned }}</td>
              <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.customer }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.task }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.activities }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.instructions }}</td>
              <td class="text-right">
                <div class="app-row-actions">
                  <button pButton type="button" class="app-action-icon app-action-icon--edit" icon="pi pi-pencil" title="Edit" (click)="noop()"></button>
                  <button pButton type="button" class="app-action-icon app-action-icon--delete" icon="pi pi-trash" title="Delete" (click)="noop()"></button>
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="6">
                <div class="py-6 text-sm text-slate-500 dark:text-slate-400">No Data Found!!</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <app-taskboard-learn-dialog [(visible)]="learnVisible"></app-taskboard-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamSchedulePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  makeDefault = false
  learnVisible = false

  resourceId: string | null = null
  fromDate = ''
  toDate = ''

  readonly users = signal<UserPick[]>([])
  readonly items = signal<ScheduleRow[]>([])
  readonly loading = signal(false)

  constructor() {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth()
    this.fromDate = new Date(y, m, 1).toISOString().slice(0, 10)
    this.toDate = new Date(y, m + 1, 0).toISOString().slice(0, 10)

    this.http
      .get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))

    this.reload()
  }

  resourceOptions() {
    return [{ label: 'All', value: null as any }, ...this.users().map((u) => ({ label: u.name, value: u.id }))]
  }

  reload() {
    this.loading.set(true)
    setTimeout(() => {
      this.items.set([])
      this.loading.set(false)
    }, 150)
  }

  noop() {}
}

