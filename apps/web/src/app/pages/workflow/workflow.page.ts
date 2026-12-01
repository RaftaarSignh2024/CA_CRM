import { NgClass, NgFor } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'
import { AuthStore } from '../../core/auth/auth.store'
import { finalize } from 'rxjs'

type DeptRow = { id: string; name: string }
type WorkCategoryRow = {
  id: string
  name: string
  dueRule: string
  hrs: string
  owner: string
  checklistPct: number
  assignedCustomers: number
}

@Component({
  selector: 'app-workflow-page',
  standalone: true,
  imports: [NgFor, NgClass, FormsModule, ButtonModule, InputTextModule, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <button type="button" class="text-xs text-blue-700 dark:text-blue-300 hover:underline" (click)="router.navigateByUrl('/app/workflow')">
            Workflow
          </button>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-sitemap text-slate-500 dark:text-slate-400"></span>
            <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Workflow</div>
          </div>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 select-none">
            <input type="checkbox" [(ngModel)]="makeDefault" (ngModelChange)="onToggleDefault()" />
            <span>Make this page default</span>
          </label>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="onLearn()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-3 app-card px-3 py-3">
        <div class="flex items-center justify-between">
          <div class="app-title">Departments</div>
          <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-cog" label="Manage" (click)="router.navigateByUrl('/app/setup/departments')"></button>
        </div>
        <div class="mt-2 border-b border-slate-200/70 dark:border-slate-700/60"></div>

        <div class="mt-3 space-y-2 max-h-[68vh] overflow-y-auto app-scrollbar-hide">
          <button
            type="button"
            class="w-full text-left rounded-lg border px-3 py-2 text-sm font-semibold"
            [ngClass]="
              selectedDeptId() === d.id
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white dark:bg-slate-900/30 border-slate-200/70 dark:border-slate-700/60'
            "
            *ngFor="let d of departments()"
            (click)="selectDept(d.id)"
          >
            {{ d.name }}
          </button>
        </div>
      </div>

      <div class="col-span-9 app-card px-3 py-2">
        <div class="flex flex-wrap items-center justify-between gap-3 px-1 py-2">
          <div class="app-title">Work Category - {{ selectedDeptName() }}</div>
          <div class="flex items-center gap-2">
            <span class="pi pi-search text-slate-500 dark:text-slate-400"></span>
            <input pInputText type="text" class="w-[320px]" [(ngModel)]="q" placeholder="Search workcategory / owner" />
            <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-refresh" label="Refresh" (click)="reload()"></button>
            <button pButton type="button" class="p-button-sm p-button-success" icon="pi pi-sitemap" label="Workflow" (click)="openManageWorkflow()"></button>
          </div>
        </div>
        <div class="border-b border-slate-200/70 dark:border-slate-700/60"></div>

        <p-table [value]="filteredItems()" [loading]="loading()" styleClass="p-datatable-sm app-workflow-table" dataKey="id">
          <ng-template pTemplate="header">
            <tr>
              <th class="w-[60px]">#</th>
              <th>Work Category</th>
              <th class="w-[220px]">Due Date(s)</th>
              <th class="w-[90px]" style="text-align:right">Hrs</th>
              <th class="w-[160px]">Owner</th>
              <th class="w-[140px]" style="text-align:center">Checklist</th>
              <th class="w-[170px]" style="text-align:right">Assigned Customer(s)</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ i + 1 }}</td>
              <td>
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{{ row.name }}</div>
                </div>
              </td>
              <td class="text-sm text-slate-700 dark:text-slate-200">
                <div class="min-w-0 truncate">{{ row.dueRule || '—' }}</div>
              </td>
              <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.hrs || '—' }}</td>
              <td>
                <div class="flex items-center gap-2 min-w-0">
                  <span class="inline-flex items-center justify-center h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    {{ (row.owner || '—').slice(0, 2).toUpperCase() }}
                  </span>
                  <div class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.owner || '—' }}</div>
                </div>
              </td>
              <td style="text-align:center">
                <p-tag [value]="row.checklistPct + '%'" [severity]="row.checklistPct >= 80 ? 'success' : row.checklistPct >= 40 ? 'warn' : 'danger'"></p-tag>
              </td>
              <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.assignedCustomers }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="7">
                <div class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No Workcategory Found!!</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkflowPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly auth = inject(AuthStore)
  private readonly destroyRef = inject(DestroyRef)

  makeDefault = false

  readonly departments = signal<DeptRow[]>([])
  readonly selectedDeptId = signal<string | null>(null)
  readonly selectedDeptName = computed(() => this.departments().find((d) => d.id === this.selectedDeptId())?.name ?? '')

  readonly items = signal<WorkCategoryRow[]>([])
  readonly loading = signal(false)
  q = ''

  readonly filteredItems = computed(() => {
    const q = this.q.trim().toLowerCase()
    const items = this.items()
    if (!q) return items
    return items.filter((x) => `${x.name} ${x.owner}`.toLowerCase().includes(q))
  })

  constructor() {
    this.makeDefault = this.auth.user()?.defaultLandingPath === '/app/workflow'
    this.reload()
  }

  onLearn() {
    this.router.navigateByUrl('/app/insights')
  }

  onToggleDefault() {
    const v = this.makeDefault
    const path = v ? '/app/workflow' : null
    this.http
      .patch<{ defaultLandingPath: string | null }>('/api/v1/users/me/preferences', { defaultLandingPath: path })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.auth.updateUser({ defaultLandingPath: res.defaultLandingPath }),
        error: () => {
          this.makeDefault = this.auth.user()?.defaultLandingPath === '/app/workflow'
        },
      })
  }

  reload() {
    this.http
      .get<DeptRow[]>('/api/v1/workflow/departments')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.departments.set(res)
        if (!this.selectedDeptId() && res[0]?.id) this.selectedDeptId.set(res[0].id)
        this.reloadWorkCategories()
      })
  }

  selectDept(id: string) {
    this.selectedDeptId.set(id)
    this.reloadWorkCategories()
  }

  reloadWorkCategories() {
    const departmentId = this.selectedDeptId()
    if (!departmentId) {
      this.items.set([])
      return
    }
    this.loading.set(true)
    this.http
      .get<{ items: WorkCategoryRow[] }>('/api/v1/workflow/work-categories', { params: { departmentId } })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (res) => {
          this.items.set(res.items ?? [])
        },
        error: () => this.items.set([]),
      })
  }

  openManageWorkflow() {
    const departmentId = this.selectedDeptId()
    if (!departmentId) return
    this.router.navigateByUrl(`/app/workflow/manage/${departmentId}`)
  }
}
