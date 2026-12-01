import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputNumberModule } from 'primeng/inputnumber'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'

type UserPick = { id: string; name: string }

type SetupRow = {
  serviceId: string
  code: string
  name: string
  monthlyDueDate: number | null
  periodicDueDates: string
  createBeforeDays: number | null
  assignToId: string | null
  estimatedMin: number | null
  estimatedFees: string | null
  estimatedCost: string | null
}

@Component({
  selector: 'app-workflow-manage-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule, InputTextModule, InputNumberModule, TableModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-start justify-between gap-4">
        <div class="min-w-0">
          <button type="button" class="text-xs text-blue-700 dark:text-blue-300 hover:underline" (click)="router.navigateByUrl('/app/workflow')">
            Workflow · View · WorkFlow Setup
          </button>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-pencil text-slate-500 dark:text-slate-400"></span>
            <div class="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Manage WorkFlow</div>
          </div>
          <div class="mt-1 text-sm text-slate-600 dark:text-slate-300">{{ departmentName() }} WorkFlow Setup</div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-arrow-left" label="Back" (click)="router.navigateByUrl('/app/workflow')"></button>
          <button pButton type="button" class="p-button-sm" icon="pi pi-save" label="Save" (click)="save()" [disabled]="saving() || loading()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <p-table [value]="rows()" [loading]="loading()" styleClass="p-datatable-sm" dataKey="serviceId">
        <ng-template pTemplate="header">
          <tr>
            <th class="w-[56px]">#</th>
            <th style="width: 240px">Work Category/Task</th>
            <th style="width: 160px">Monthly Due Date</th>
            <th>Periodic Due Dates</th>
            <th style="width: 140px">Create Before(Days)</th>
            <th style="width: 240px">Assign To</th>
            <th style="width: 120px">Est. (hrs)</th>
            <th style="width: 120px">Est. Fees</th>
            <th style="width: 120px">Est. (cost)</th>
          </tr>
        </ng-template>

        <ng-template pTemplate="body" let-row let-i="rowIndex">
          <tr>
            <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ i + 1 }}</td>
            <td>
              <div class="min-w-0">
                <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{{ row.name }}</div>
                <div class="app-mono text-[11px] text-slate-500 dark:text-slate-400">{{ row.code }}</div>
              </div>
            </td>
            <td>
              <p-dropdown
                class="block"
                styleClass="w-full"
                [options]="monthDayOptions()"
                [(ngModel)]="row.monthlyDueDate"
                optionLabel="label"
                optionValue="value"
                appendTo="body"
                placeholder="Choose day"
              ></p-dropdown>
            </td>
            <td>
              <input pInputText class="w-full" [(ngModel)]="row.periodicDueDates" placeholder="Choose dates to repeat (e.g. 05,15,25)" />
            </td>
            <td>
              <p-inputNumber class="w-full" [(ngModel)]="row.createBeforeDays" [min]="0" [useGrouping]="false"></p-inputNumber>
            </td>
            <td>
              <p-dropdown
                class="block"
                styleClass="w-full"
                [options]="users()"
                [(ngModel)]="row.assignToId"
                optionLabel="name"
                optionValue="id"
                appendTo="body"
                placeholder="Choose a Manager"
                [filter]="true"
                filterBy="name"
                [showClear]="true"
              ></p-dropdown>
            </td>
            <td>
              <p-inputNumber class="w-full" [(ngModel)]="row.estimatedMin" [min]="0" [useGrouping]="false" [suffix]="' min'"></p-inputNumber>
            </td>
            <td>
              <input pInputText class="w-full" [(ngModel)]="row.estimatedFees" />
            </td>
            <td>
              <input pInputText class="w-full" [(ngModel)]="row.estimatedCost" />
            </td>
          </tr>
        </ng-template>

        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="9">
              <div class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No Workcategory Found!!</div>
            </td>
          </tr>
        </ng-template>
      </p-table>

      <div *ngIf="error()" class="px-1 py-3 text-sm text-red-700 dark:text-red-300">{{ error() }}</div>
      <div *ngIf="savedMsg()" class="px-1 py-3 text-sm text-emerald-700 dark:text-emerald-300">{{ savedMsg() }}</div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkflowManagePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly route = inject(ActivatedRoute)
  private readonly destroyRef = inject(DestroyRef)

  readonly departmentName = signal('')
  readonly users = signal<UserPick[]>([])
  readonly rows = signal<SetupRow[]>([])
  readonly loading = signal(false)
  readonly saving = signal(false)
  readonly error = signal<string | null>(null)
  readonly savedMsg = signal<string | null>(null)

  readonly monthDayOptions = computed(() => {
    const opts = [{ label: '—', value: null as any }]
    for (let i = 1; i <= 31; i += 1) opts.push({ label: String(i).padStart(2, '0'), value: i })
    return opts
  })

  constructor() {
    const departmentId = String(this.route.snapshot.paramMap.get('departmentId') ?? '')
    if (!departmentId) {
      this.router.navigateByUrl('/app/workflow')
      return
    }

    this.http
      .get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))

    this.load(departmentId)
  }

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return String(m[0] ?? fallback)
    return fallback
  }

  load(departmentId: string) {
    this.error.set(null)
    this.savedMsg.set(null)
    this.loading.set(true)
    this.http
      .get<{ department: { id: string; name: string }; items: SetupRow[] }>('/api/v1/workflow/setup', { params: { departmentId } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.departmentName.set(res.department?.name ?? '')
          this.rows.set((res.items ?? []).map((r) => ({ ...r, periodicDueDates: r.periodicDueDates ?? '' })))
          this.loading.set(false)
        },
        error: (e) => {
          this.error.set(this.msg(e, 'Failed to load workflow setup'))
          this.rows.set([])
          this.loading.set(false)
        },
      })
  }

  save() {
    const departmentId = String(this.route.snapshot.paramMap.get('departmentId') ?? '')
    if (!departmentId) return
    this.error.set(null)
    this.savedMsg.set(null)
    this.saving.set(true)
    this.http
      .patch<{ saved: number }>('/api/v1/workflow/setup', {
        departmentId,
        items: this.rows().map((r) => ({
          serviceId: r.serviceId,
          monthlyDueDate: r.monthlyDueDate ?? undefined,
          periodicDueDates: r.periodicDueDates?.trim() || undefined,
          createBeforeDays: r.createBeforeDays ?? undefined,
          assignToId: r.assignToId ?? undefined,
          estimatedMin: r.estimatedMin ?? undefined,
          estimatedFees: r.estimatedFees ?? undefined,
          estimatedCost: r.estimatedCost ?? undefined,
        })),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.set(false)
          this.savedMsg.set(`Saved ${res.saved} item(s)`)
        },
        error: (e) => {
          this.saving.set(false)
          this.error.set(this.msg(e, 'Failed to save workflow setup'))
        },
      })
  }
}
