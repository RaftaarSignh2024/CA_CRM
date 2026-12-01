import { NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'

type DepartmentRow = { id: string; name: string }
type ServiceRow = { id: string; code: string; name: string; department?: string | null; periodicity?: string | null }

@Component({
  selector: 'app-work-category-page',
  standalone: true,
  imports: [NgIf, FormsModule, ButtonModule, DialogModule, DropdownModule, InputTextModule, TableModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Workflow</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-briefcase text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Manage Work Category</div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-refresh" label="Refresh" (click)="reload()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="grid grid-cols-12 gap-4 items-end">
        <div class="col-span-12 md:col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Department</div>
          <p-dropdown
            class="block mt-1"
            styleClass="w-full"
            [options]="departments()"
            [(ngModel)]="departmentName"
            optionLabel="name"
            optionValue="name"
            placeholder="Choose department"
            [filter]="true"
            filterBy="name"
            appendTo="body"
            (onChange)="reload()"
          ></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-5">
          <div class="text-xs text-slate-500 dark:text-slate-400">Search</div>
          <div class="app-search mt-1">
            <span class="pi pi-search"></span>
            <input pInputText class="w-full" [(ngModel)]="q" placeholder="Search work category" (keyup.enter)="reload()" />
          </div>
        </div>

        <div class="col-span-12 md:col-span-3 flex items-center justify-end gap-2">
          <button pButton type="button" class="p-button-sm" icon="pi pi-plus" label="Add New" (click)="openCreate()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <div *ngIf="pageError()" class="px-1 pb-2 text-sm text-red-700 dark:text-red-300">{{ pageError() }}</div>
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
            <th style="width: 5%">#</th>
            <th style="width: 35%">Workcategory</th>
            <th style="width: 12%">Fees</th>
            <th style="width: 12%">Doc Required</th>
            <th style="width: 10%">Activity List</th>
            <th style="width: 10%">Outcome Doc</th>
            <th style="width: 16%" class="text-right">Action</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row let-i="rowIndex">
          <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
            <td class="app-mono text-xs text-slate-500">{{ (page() - 1) * pageSize() + i + 1 }}</td>
            <td class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ row.name }}</td>
            <td class="app-mono text-sm text-slate-900 dark:text-slate-100 font-semibold">₹0</td>
            <td class="text-center text-sm">0</td>
            <td class="text-center text-sm">0</td>
            <td class="text-center text-sm">0</td>
            <td class="text-right">
              <div class="flex items-center justify-end gap-1">
                <button pButton type="button" class="p-button-sm p-button-info p-button-outlined px-2 py-1 h-auto" icon="pi pi-pencil" label="Edit" (click)="openEdit(row)"></button>
                <button pButton type="button" class="p-button-sm p-button-danger p-button-outlined p-1 h-8 w-8" icon="pi pi-trash" (click)="remove(row)"></button>
                <button pButton type="button" class="p-button-sm p-button-success p-button-outlined p-1 h-8 w-8" icon="pi pi-copy" title="Duplicate"></button>
              </div>
            </td>
          </tr>
        </ng-template>
        <ng-template pTemplate="emptymessage">
          <tr>
            <td colspan="7" class="py-12 text-center text-slate-500 italic border-b-0">No work categories found.</td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <p-dialog [(visible)]="show" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: '600px' }">
      <ng-template pTemplate="header">
        <div class="text-lg font-semibold text-slate-700 dark:text-slate-100 px-4 pt-2">Create New Work Category</div>
      </ng-template>

      <div class="px-8 py-4">
        <div class="grid grid-cols-12 gap-x-6 gap-y-4 items-center">
          <!-- Department -->
          <div class="col-span-4 text-right font-bold text-slate-700 dark:text-slate-300 text-sm">Department</div>
          <div class="col-span-8">
            <p-dropdown
              styleClass="w-full"
              [options]="departments()"
              [(ngModel)]="department"
              optionLabel="name"
              optionValue="name"
              placeholder="Choose"
              [filter]="true"
              filterBy="name"
              appendTo="body"
            ></p-dropdown>
          </div>

          <!-- Work Category -->
          <div class="col-span-4 text-right font-bold text-slate-700 dark:text-slate-300 text-sm">Work Category</div>
          <div class="col-span-8">
            <input pInputText class="w-full" [(ngModel)]="name" (ngModelChange)="onNameChange()" />
          </div>

          <!-- Fees -->
          <div class="col-span-4 text-right font-bold text-slate-700 dark:text-slate-300 text-sm">Fees</div>
          <div class="col-span-8">
            <input pInputText type="number" class="w-full font-mono" [(ngModel)]="fees" />
          </div>

          <!-- Instance Per Year -->
          <div class="col-span-4 text-right font-bold text-slate-700 dark:text-slate-300 text-sm">Instance Per Year</div>
          <div class="col-span-8">
            <input pInputText type="number" class="w-full" [(ngModel)]="instancesPerYear" />
          </div>

          <!-- Is Active -->
          <div class="col-span-4 text-right font-bold text-slate-700 dark:text-slate-300 text-sm">Is Active</div>
          <div class="col-span-8">
            <input type="checkbox" class="w-5 h-5 accent-emerald-600" [(ngModel)]="isActive" />
          </div>
        </div>

        <div *ngIf="error()" class="mt-4 text-sm text-red-600 font-semibold text-center">{{ error() }}</div>
        
        <div class="mt-6 flex justify-center gap-3">
          <button pButton type="button" class="p-button-success h-9 px-6 font-bold" label="Submit" (click)="save()" [disabled]="saving()"></button>
          <button pButton type="button" class="p-button-outlined p-button-danger h-9 px-6 font-bold" label="Cancel" (click)="close()"></button>
        </div>
      </div>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkCategoryPageComponent {
  private readonly http = inject(HttpClient)
  private readonly destroyRef = inject(DestroyRef)

  readonly departments = signal<Array<DepartmentRow & { name: string }>>([])
  departmentName: string | null = null

  q = ''
  readonly items = signal<any[]>([])
  readonly total = signal(0)
  readonly loading = signal(false)
  readonly page = signal(1)
  readonly pageSize = signal(25)
  readonly pageError = signal<string | null>(null)

  show = false
  readonly editId = signal<string | null>(null)
  name = ''
  code = ''
  department: string | null = null
  fees = 0
  instancesPerYear = 1
  isActive = true
  readonly saving = signal(false)
  readonly error = signal<string | null>(null)

  private codeTouched = false

  constructor() {
    this.loadDepartments()
    setTimeout(() => this.reload())
  }

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return m.join(', ')
    return fallback
  }

  loadDepartments() {
    this.http
      .get<{ items: DepartmentRow[] }>('/api/v1/setup/departments', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const items = (res?.items ?? []).map((d) => ({ id: d.id, name: d.name }))
          this.departments.set(items)
          if (!this.departmentName && items.length) {
            this.departmentName = items[0].name
          }
        },
        error: (e) => this.pageError.set(this.msg(e, 'Failed to load departments')),
      })
  }

  onLazyLoad(ev: TableLazyLoadEvent) {
    const rows = Number(ev.rows ?? 25) || 25
    const first = Number(ev.first ?? 0) || 0
    const page = Math.floor(first / rows) + 1
    this.page.set(page)
    this.pageSize.set(rows)
    this.reload()
  }

  reload() {
    this.pageError.set(null)
    this.loading.set(true)
    this.http
      .get<{ total: number; items: ServiceRow[] }>('/api/v1/catalog/services', {
        params: {
          q: this.q.trim() || '',
          department: this.departmentName || '',
          page: String(this.page()),
          pageSize: String(this.pageSize()),
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.items.set(res?.items ?? [])
          this.total.set(Number(res?.total ?? 0) || 0)
          this.loading.set(false)
        },
        error: (e) => {
          this.pageError.set(this.msg(e, 'Failed to load work categories'))
          this.items.set([])
          this.total.set(0)
          this.loading.set(false)
        },
      })
  }

  openCreate() {
    this.error.set(null)
    this.editId.set(null)
    this.name = ''
    this.code = ''
    this.department = this.departmentName
    this.fees = 0
    this.instancesPerYear = 1
    this.isActive = true
    this.codeTouched = false
    this.show = true
  }

  openEdit(row: any) {
    this.error.set(null)
    this.editId.set(row.id)
    this.name = row.name
    this.code = row.code
    this.department = row.department ?? this.departmentName
    this.fees = Number(row.fees) || 0
    this.instancesPerYear = row.instancesPerYear ?? 1
    this.isActive = row.isActive ?? true
    this.codeTouched = true
    this.show = true
  }

  close() {
    this.show = false
  }

  onNameChange() {
    if (this.codeTouched) return
    const next = this.slugToCode(this.name)
    if (next) this.code = next
  }

  private slugToCode(v: string) {
    return v
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 50)
  }

  save() {
    this.error.set(null)
    const name = this.name.trim()
    const code = this.code.trim().toUpperCase()
    if (!name) {
      this.error.set('Workcategory name is required')
      return
    }
    if (!code) {
      this.error.set('Code is required')
      return
    }
    this.saving.set(true)
    const id = this.editId()
    const payload = {
      name,
      code,
      department: this.department || undefined,
      fees: this.fees,
      instancesPerYear: this.instancesPerYear,
      isActive: this.isActive
    }
    
    const req = id
      ? this.http.patch(`/api/v1/catalog/services/${id}`, payload)
      : this.http.post('/api/v1/catalog/services', payload)

    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false)
        this.show = false
        this.reload()
      },
      error: (e) => {
        this.error.set(this.msg(e, 'Failed to save work category'))
        this.saving.set(false)
      },
    })
  }

  remove(row: ServiceRow) {
    const ok = window.confirm(`Delete work category "${row.name}"?`)
    if (!ok) return
    this.http
      .delete(`/api/v1/catalog/services/${row.id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.reload(),
        error: (e) => this.pageError.set(this.msg(e, 'Failed to delete work category')),
      })
  }
}
