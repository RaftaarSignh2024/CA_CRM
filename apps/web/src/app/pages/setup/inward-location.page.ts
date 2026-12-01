import { DatePipe, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { InputTextModule } from 'primeng/inputtext'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'

type LocationRow = {
  id: string
  name: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

@Component({
  selector: 'app-inward-location-page',
  standalone: true,
  imports: [NgIf, DatePipe, FormsModule, ButtonModule, CheckboxModule, DialogModule, InputTextModule, TableModule, TagModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Manage</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-inbox text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Inward Location</div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-5 app-card px-4 py-4">
        <div class="flex items-center justify-between">
          <div class="app-section-title">About</div>
          <span class="pi pi-info-circle text-slate-500 dark:text-slate-400"></span>
        </div>
        <div class="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Here you can define locations to store inward files to your organization. Like Drawer-1, Locker-1, lower
          wardrobe etc.
        </div>

        <div class="mt-6 border-t border-slate-200/70 dark:border-slate-700/60 pt-4">
          <div class="app-section-title">Create New Location</div>
          <div class="mt-3 space-y-3">
            <div>
              <div class="text-xs text-slate-500 dark:text-slate-400">Location</div>
              <input pInputText class="w-full mt-1" [(ngModel)]="name" />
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
      </div>

      <div class="col-span-7 app-card px-3 py-2">
        <div class="app-table-toolbar">
          <div class="app-section-title">Locations</div>
          <div class="app-table-tools">
            <div class="app-search">
              <span class="pi pi-search"></span>
              <input pInputText type="text" [(ngModel)]="q" placeholder="Search location" class="w-[260px]" />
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
              <th style="width: 50%">Location</th>
              <th style="width: 14%">Active</th>
              <th style="width: 26%">Updated</th>
              <th style="width: 10%" class="text-right">Action</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.name }}</td>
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
        </p-table>
      </div>
    </div>

    <p-dialog [(visible)]="editVisible" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: '520px' }">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Edit location</div>
      </ng-template>

      <div class="space-y-3">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Location</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="editName" />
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
export class InwardLocationPageComponent {
  private readonly http = inject(HttpClient)
  private readonly destroyRef = inject(DestroyRef)

  name = ''
  isActive = true
  q = ''

  readonly page = signal(1)
  readonly pageSize = signal(50)
  readonly total = signal(0)
  readonly items = signal<LocationRow[]>([])
  readonly loading = signal(false)
  readonly submitting = signal(false)
  readonly error = signal<string | null>(null)

  editVisible = false
  editId: string | null = null
  editName = ''
  editIsActive = true
  readonly editSubmitting = signal(false)
  readonly editError = signal<string | null>(null)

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
      .get<{ total: number; items: LocationRow[] }>('/api/v1/setup/inward-locations', {
        params: { q: this.q || '', page: String(this.page()), pageSize: String(this.pageSize()) },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.total.set(res.total)
          this.items.set(res.items)
          this.loading.set(false)
        },
        error: () => this.loading.set(false),
      })
  }

  reset() {
    this.name = ''
    this.isActive = true
    this.error.set(null)
  }

  create() {
    this.error.set(null)
    if (!this.name.trim()) {
      this.error.set('Location is required')
      return
    }
    this.submitting.set(true)
    this.http
      .post('/api/v1/setup/inward-locations', { name: this.name.trim(), isActive: this.isActive })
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

  openEdit(row: LocationRow) {
    this.editError.set(null)
    this.editId = row.id
    this.editName = row.name
    this.editIsActive = !!row.isActive
    this.editVisible = true
  }

  closeEdit() {
    this.editVisible = false
    this.editId = null
    this.editName = ''
    this.editIsActive = true
    this.editError.set(null)
  }

  saveEdit() {
    if (!this.editId) return
    this.editError.set(null)
    if (!this.editName.trim()) {
      this.editError.set('Location is required')
      return
    }
    this.editSubmitting.set(true)
    this.http
      .patch(`/api/v1/setup/inward-locations/${this.editId}`, { name: this.editName.trim(), isActive: this.editIsActive })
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

  remove(row: LocationRow) {
    const ok = window.confirm(`Delete location "${row.name}"?`)
    if (!ok) return
    this.http
      .delete(`/api/v1/setup/inward-locations/${row.id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.reload(),
        error: (e) => this.error.set(typeof e?.error?.message === 'string' ? e.error.message : 'Failed to delete'),
      })
  }
}
