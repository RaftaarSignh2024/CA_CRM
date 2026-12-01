import { DatePipe, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { finalize } from 'rxjs'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type UserRow = { id: string; name: string; email: string }
type DepartmentRow = {
  id: string
  name: string
  isActive: boolean
  manager?: UserRow | null
  createdAt: string
  updatedAt: string
}

@Component({
  selector: 'app-departments-page',
  standalone: true,
  imports: [NgIf, DatePipe, FormsModule, ButtonModule, CheckboxModule, DialogModule, DropdownModule, InputTextModule, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Setup</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-sitemap text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Departments</div>
          </div>
        </div>
      </div>
    </div>

    <!-- DEBUG BANNER (Temporary) -->
    <div class="bg-blue-100 text-blue-900 p-2 text-xs font-mono mt-2 rounded">
      DEBUG: loading={{ loading() }} | items={{ items().length }} | total={{ total() }} | error={{ error() || 'null' }}
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-4 app-card px-4 py-3">
        <div class="app-section-title">Create Department</div>
        <div class="mt-3 space-y-3">
          <div>
            <div class="text-xs text-slate-500 dark:text-slate-400">Department</div>
            <input pInputText class="w-full mt-1" [(ngModel)]="name" />
          </div>

          <div>
            <div class="text-xs text-slate-500 dark:text-slate-400">Manager</div>
            <p-dropdown
              class="block mt-1"
              styleClass="w-full"
              [options]="users()"
              [(ngModel)]="managerId"
              optionLabel="name"
              optionValue="id"
              placeholder="Select Manager"
              [filter]="true"
              filterBy="name"
              appendTo="body"
            ></p-dropdown>
          </div>

          <div class="flex items-center gap-3">
            <div class="text-xs text-slate-500 dark:text-slate-400">Is Active</div>
            <p-checkbox [(ngModel)]="isActive" [binary]="true"></p-checkbox>
          </div>

          <div class="flex items-center gap-2">
            <button pButton type="button" class="p-button-sm" label="Submit" (click)="create()" [disabled]="submitting()"></button>
            <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="reset()"></button>
          </div>

          <div *ngIf="error()" class="text-sm text-red-700 dark:text-red-300">{{ error() }}</div>
        </div>
      </div>

      <div class="col-span-8 app-card px-3 py-2">
        <div class="app-table-toolbar">
          <div class="app-section-title">All Departments</div>
          <div class="app-table-tools">
            <div class="app-search">
              <span class="pi pi-search"></span>
              <input pInputText type="text" [(ngModel)]="q" placeholder="Search department" class="w-[260px]" />
            </div>
            <button pButton type="button" icon="pi pi-refresh" class="p-button-text p-button-sm" (click)="reload()"></button>
          </div>
        </div>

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
              <th style="width: 30%">Department</th>
              <th style="width: 24%">Manager</th>
              <th style="width: 12%">Active</th>
              <th style="width: 24%">Updated</th>
              <th style="width: 10%" class="text-right">Action</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.name }}</td>
              <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.manager?.name || '—' }}</td>
              <td><p-tag [value]="row.isActive ? 'Yes' : 'No'" [severity]="row.isActive ? 'success' : 'danger'"></p-tag></td>
              <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ row.updatedAt | date: 'dd-MMM HH:mm' }}</td>
              <td class="text-right">
                <div class="app-row-actions">
                  <button pButton type="button" class="app-action-icon app-action-icon--edit" icon="pi pi-pencil" title="Edit" (click)="openEdit(row)"></button>
                  <button pButton type="button" class="app-action-icon app-action-icon--delete" icon="pi pi-trash" title="Delete" (click)="remove(row)"></button>
                </div>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5" class="py-12 text-center text-slate-500 italic">No departments found.</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <p-dialog [(visible)]="editVisible" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: '520px' }">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Edit department</div>
      </ng-template>

      <div class="space-y-3">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Department</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="editName" />
        </div>

        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Manager</div>
          <p-dropdown
            class="block mt-1"
            styleClass="w-full"
            [options]="users()"
            [(ngModel)]="editManagerId"
            optionLabel="name"
            optionValue="id"
            placeholder="Select Manager"
            [filter]="true"
            filterBy="name"
            appendTo="body"
            [showClear]="true"
          ></p-dropdown>
        </div>

        <div class="flex items-center gap-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Is Active</div>
          <p-checkbox [(ngModel)]="editIsActive" [binary]="true"></p-checkbox>
        </div>

        <div *ngIf="editError()" class="text-sm text-red-700 dark:text-red-300">{{ editError() }}</div>
      </div>

      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="closeEdit()" [disabled]="editSubmitting()"></button>
        <button pButton type="button" class="p-button-sm" label="Save" (click)="saveEdit()" [disabled]="editSubmitting()"></button>
      </ng-template>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DepartmentsPageComponent {
  private readonly http = inject(HttpClient)
  private readonly destroyRef = inject(DestroyRef)

  readonly users = signal<UserRow[]>([])

  name = ''
  managerId: string | null = null
  isActive = true

  q = ''
  readonly page = signal(1)
  readonly pageSize = signal(25)
  readonly total = signal(0)
  readonly items = signal<DepartmentRow[]>([])
  readonly loading = signal(false)
  readonly submitting = signal(false)
  readonly error = signal<string | null>(null)

  editVisible = false
  editId: string | null = null
  editName = ''
  editManagerId: string | null = null
  editIsActive = true
  readonly editSubmitting = signal(false)
  readonly editError = signal<string | null>(null)

  constructor() {
    this.http
      .get<{ items: UserRow[] }>('/api/v1/users/pick', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.users.set(res.items ?? []),
        error: () => this.users.set([]),
      })

    setTimeout(() => this.reload())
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
      .get<{ total: number; items: DepartmentRow[] }>('/api/v1/setup/departments', {
        params: { q: this.q || '', page: String(this.page()), pageSize: String(this.pageSize()) },
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (res) => {
          this.total.set(res?.total || 0)
          this.items.set(res?.items || [])
        },
        error: (e) => {
          this.error.set(typeof e?.error?.message === 'string' ? e.error.message : 'Failed to load data')
        },
      })
  }

  reset() {
    this.name = ''
    this.managerId = null
    this.isActive = true
    this.error.set(null)
  }

  create() {
    this.error.set(null)
    if (!this.name.trim()) {
      this.error.set('Department is required')
      return
    }
    this.submitting.set(true)
    this.http
      .post('/api/v1/setup/departments', {
        name: this.name.trim(),
        managerId: this.managerId || undefined,
        isActive: this.isActive,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.submitting.set(false)
          this.reset()
          this.reload()
        },
        error: (e) => {
          this.error.set(typeof e?.error?.message === 'string' ? e.error.message : 'Failed to create')
          this.submitting.set(false)
        },
      })
  }

  openEdit(row: DepartmentRow) {
    this.editError.set(null)
    this.editId = row.id
    this.editName = row.name
    this.editManagerId = row.manager?.id ?? null
    this.editIsActive = !!row.isActive
    this.editVisible = true
  }

  closeEdit() {
    this.editVisible = false
    this.editId = null
    this.editName = ''
    this.editManagerId = null
    this.editIsActive = true
    this.editError.set(null)
  }

  saveEdit() {
    if (!this.editId) return
    this.editError.set(null)
    if (!this.editName.trim()) {
      this.editError.set('Department is required')
      return
    }
    this.editSubmitting.set(true)
    this.http
      .patch(`/api/v1/setup/departments/${this.editId}`, {
        name: this.editName.trim(),
        managerId: this.editManagerId,
        isActive: this.editIsActive,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.editSubmitting.set(false)
          this.closeEdit()
          this.reload()
        },
        error: (e) => {
          this.editError.set(typeof e?.error?.message === 'string' ? e.error.message : 'Failed to update')
          this.editSubmitting.set(false)
        },
      })
  }

  remove(row: DepartmentRow) {
    const ok = window.confirm(`Delete department "${row.name}"?`)
    if (!ok) return
    this.http
      .delete(`/api/v1/setup/departments/${row.id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.reload(),
        error: (e) => this.error.set(typeof e?.error?.message === 'string' ? e.error.message : 'Failed to delete'),
      })
  }
}
