import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'
import { CustomerLearnDialogComponent } from './customer-learn-dialog.component'

type GroupPick = { id: string; name: string }
type DeptPick = { id: string; name: string }
type UserPick = { id: string; name: string }

type IndexRow = {
  id: string
  customerCode?: string | null
  legalName: string
  pan?: string | null
  gstin?: string | null
  branch?: string | null
  constitution?: string | null
  group?: { id: string; name: string } | null
  department?: { id: string; name: string } | null
  accountManager?: { id: string; name: string } | null
  updatedAt: string
  status: string
}

type FilterKey =
  | 'CUSTOMER_NAME'
  | 'FILE_NUMBER'
  | 'DEPARTMENT'
  | 'GROUP'
  | 'CONSTITUTION'
  | 'BRANCH'
  | 'CUSTOMER_CODE'
  | 'ACCOUNT_MANAGER'

@Component({
  selector: 'app-customer-index-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, TagModule, CustomerLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Customer · Customer Index</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-book text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Customer Index</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-plus" label="New Customer" (click)="router.navigateByUrl('/app/customers/new')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-users" label="Customer Group" (click)="router.navigateByUrl('/app/customers/groups')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Import" (click)="router.navigateByUrl('/app/import/customers')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-building" label="Customer" (click)="router.navigateByUrl('/app/customers')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-th-large" label="Customer Matrix" (click)="router.navigateByUrl('/app/matrix')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-12 lg:col-span-4">
        <div class="app-card px-4 py-4">
          <div class="app-section-title">Filter By</div>
          <div class="mt-3 space-y-2">
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="CUSTOMER_NAME" />
              <span>Customer Name</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="FILE_NUMBER" />
              <span>File Number</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="DEPARTMENT" />
              <span>Department</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="GROUP" />
              <span>Group</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="CONSTITUTION" />
              <span>Constitution</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="BRANCH" />
              <span>Branch</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="CUSTOMER_CODE" />
              <span>Customer Code</span>
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="radio" name="filter" [(ngModel)]="filter" value="ACCOUNT_MANAGER" />
              <span>Account Manager</span>
            </label>
          </div>

          <div class="mt-6">
            <div class="text-xs font-semibold text-slate-700 dark:text-slate-200">{{ inputLabel() }}</div>

            <div class="mt-2" *ngIf="filter === 'GROUP'">
              <p-dropdown
                class="block"
                styleClass="w-full"
                [options]="groups()"
                [(ngModel)]="groupId"
                optionLabel="name"
                optionValue="id"
                placeholder="Select Group"
                [filter]="true"
                filterBy="name"
                appendTo="body"
              ></p-dropdown>
            </div>

            <div class="mt-2" *ngIf="filter === 'DEPARTMENT'">
              <p-dropdown
                class="block"
                styleClass="w-full"
                [options]="departments()"
                [(ngModel)]="departmentId"
                optionLabel="name"
                optionValue="id"
                placeholder="Select Department"
                [filter]="true"
                filterBy="name"
                appendTo="body"
              ></p-dropdown>
            </div>

            <div class="mt-2" *ngIf="filter === 'ACCOUNT_MANAGER'">
              <p-dropdown
                class="block"
                styleClass="w-full"
                [options]="users()"
                [(ngModel)]="accountManagerId"
                optionLabel="name"
                optionValue="id"
                placeholder="Select Manager"
                [filter]="true"
                filterBy="name"
                appendTo="body"
              ></p-dropdown>
            </div>

            <div class="mt-2" *ngIf="filter !== 'GROUP' && filter !== 'DEPARTMENT' && filter !== 'ACCOUNT_MANAGER'">
              <input pInputText class="w-full" [(ngModel)]="q" />
            </div>

            <div class="mt-3 flex items-center justify-end">
              <button pButton type="button" class="p-button-sm" icon="pi pi-search" label="Search" (click)="search()" [disabled]="loading()"></button>
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 lg:col-span-8">
        <div class="app-card px-4 py-4">
          <div class="app-section-title">View Customer(s)</div>
          <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ error() }}</div>

          <div *ngIf="!loading() && items().length === 0" class="mt-12 text-center text-xl text-slate-600 dark:text-slate-300">
            No Data Found..!!
          </div>

          <div class="mt-4" *ngIf="items().length">
            <p-table [value]="items()" styleClass="p-datatable-sm" [loading]="loading()">
              <ng-template pTemplate="header">
                <tr>
                  <th style="width: 90px">Code</th>
                  <th>Customer</th>
                  <th style="width: 140px">Group</th>
                  <th style="width: 140px">Department</th>
                  <th style="width: 160px">Account Manager</th>
                  <th style="width: 120px">Status</th>
                </tr>
              </ng-template>
              <ng-template pTemplate="body" let-row>
                <tr>
                  <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.customerCode || '—' }}</td>
                  <td>
                    <div class="min-w-0">
                      <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{{ row.legalName }}</div>
                      <div class="app-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        PAN: {{ row.pan || '—' }} · GSTIN: {{ row.gstin || '—' }}
                      </div>
                      <div class="text-xs text-slate-500 dark:text-slate-400 truncate" *ngIf="row.branch || row.constitution">
                        {{ row.branch || '—' }} · {{ row.constitution || '—' }}
                      </div>
                    </div>
                  </td>
                  <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.group?.name || '—' }}</td>
                  <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.department?.name || '—' }}</td>
                  <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.accountManager?.name || '—' }}</td>
                  <td><p-tag [value]="row.status" severity="info"></p-tag></td>
                </tr>
              </ng-template>
            </p-table>
          </div>
        </div>
      </div>
    </div>

    <app-customer-learn-dialog [(visible)]="learnVisible"></app-customer-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerIndexPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filter: FilterKey = 'CUSTOMER_NAME'
  q = ''
  groupId: string | null = null
  departmentId: string | null = null
  accountManagerId: string | null = null

  readonly groups = signal<GroupPick[]>([])
  readonly departments = signal<DeptPick[]>([])
  readonly users = signal<UserPick[]>([])

  readonly items = signal<IndexRow[]>([])
  readonly loading = signal(false)
  readonly error = signal<string | null>(null)

  learnVisible = false

  readonly inputLabel = computed(() => {
    if (this.filter === 'CUSTOMER_NAME') return 'Enter Customer Name'
    if (this.filter === 'FILE_NUMBER') return 'Enter File Number'
    if (this.filter === 'DEPARTMENT') return 'Select Department'
    if (this.filter === 'GROUP') return 'Select Group'
    if (this.filter === 'CONSTITUTION') return 'Enter Constitution'
    if (this.filter === 'BRANCH') return 'Enter Branch'
    if (this.filter === 'CUSTOMER_CODE') return 'Enter Customer Code'
    if (this.filter === 'ACCOUNT_MANAGER') return 'Select Account Manager'
    return 'Search'
  })

  constructor() {
    this.http
      .get<{ items: GroupPick[] }>('/api/v1/clients/groups')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.groups.set(res.items ?? []))

    this.http
      .get<{ items: DeptPick[] }>('/api/v1/setup/departments', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.departments.set((res.items ?? []).map((d: any) => ({ id: d.id, name: d.name }))))

    this.http
      .get<{ items: UserPick[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))
  }

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return String(m[0] ?? fallback)
    return fallback
  }

  search() {
    this.error.set(null)
    this.loading.set(true)
    this.http
      .get<{ items: IndexRow[] }>('/api/v1/clients/index', {
        params: {
          filter: this.filter,
          q: this.q.trim() || '',
          groupId: this.groupId || '',
          departmentId: this.departmentId || '',
          accountManagerId: this.accountManagerId || '',
          page: '1',
          pageSize: '200',
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.items.set(res.items ?? [])
          this.loading.set(false)
        },
        error: (e) => {
          this.items.set([])
          this.loading.set(false)
          this.error.set(this.msg(e, 'Search failed'))
        },
      })
  }

  noop() {}
}
