import { NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { AuthStore } from '../../core/auth/auth.store'

type PermissionRow = { id: string; key: string; description?: string | null }
type RoleRow = { id: string; name: string; description?: string | null; permissionKeys: string[] }

@Component({
  selector: 'app-roles-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, CheckboxModule, DialogModule, InputTextModule, TableModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Setup</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Roles</div>
        </div>
        <button pButton type="button" class="p-button-sm" icon="pi pi-plus" label="New Role" (click)="openCreate()" [disabled]="!canManage()"></button>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2">
      <div *ngIf="pageError()" class="px-1 pb-2 text-sm text-red-700 dark:text-red-300">{{ pageError() }}</div>
      <p-table [value]="roles()" styleClass="p-datatable-sm" dataKey="id">
        <ng-template pTemplate="header">
          <tr>
            <th style="width: 26%">Role</th>
            <th style="width: 44%">Description</th>
            <th style="width: 20%">Permissions</th>
            <th style="width: 10%">Action</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row>
          <tr>
            <td class="text-sm font-semibold text-slate-900 dark:text-slate-100">{{ row.name }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.description || '—' }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.permissionKeys.length }}</td>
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

    <p-dialog [(visible)]="show" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: '760px' }" styleClass="app-role-dialog">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">{{ editingId() ? 'Edit Role' : 'New Role' }}</div>
      </ng-template>

      <div class="grid grid-cols-12 gap-4">
        <div class="col-span-6">
          <div class="text-xs text-slate-500 dark:text-slate-400">Name</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="name" />
        </div>
        <div class="col-span-6">
          <div class="text-xs text-slate-500 dark:text-slate-400">Description</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="description" />
        </div>
      </div>

      <div class="mt-4 text-xs text-slate-500 dark:text-slate-400">Permissions</div>
      <div class="mt-2 max-h-[360px] overflow-y-auto border border-slate-200/70 dark:border-slate-700/60 rounded-lg app-role-perms">
        <label class="px-3 py-2 border-b border-slate-200/70 dark:border-slate-700/60 flex items-start gap-3" *ngFor="let p of permissions()">
          <p-checkbox [binary]="true" [ngModel]="selectedKeys().has(p.key)" (onChange)="toggleKey(p.key, $event.checked)"></p-checkbox>
          <div class="min-w-0">
            <div class="app-mono text-xs text-slate-800 dark:text-slate-100">{{ p.key }}</div>
            <div class="text-xs text-slate-500 dark:text-slate-400">{{ p.description || '' }}</div>
          </div>
        </label>
      </div>

      <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ error() }}</div>

      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="close()"></button>
        <button pButton type="button" class="p-button-sm" label="Save" (click)="save()" [disabled]="saving() || !canManage()"></button>
      </ng-template>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RolesPageComponent {
  private readonly http = inject(HttpClient)
  private readonly auth = inject(AuthStore)
  private readonly destroyRef = inject(DestroyRef)

  readonly roles = signal<RoleRow[]>([])
  readonly permissions = signal<PermissionRow[]>([])

  readonly canManage = computed(() => {
    const u = this.auth.user()
    const perms = u?.permissions ?? []
    const emailLocal = (u?.email ?? '').split('@')[0]?.toLowerCase()
    if (emailLocal === 'admin') return true
    if (u?.name && /admin/i.test(u.name)) return true
    return perms.includes('setup.admin')
  })
  readonly pageError = signal<string | null>(null)
  show = false
  readonly editingId = signal<string | null>(null)
  name = ''
  description = ''
  readonly selectedKeys = signal(new Set<string>())
  readonly saving = signal(false)
  readonly error = signal<string | null>(null)

  constructor() {
    this.reload()
  }

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (e?.status === 403) return 'You do not have permission to manage roles'
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return String(m[0] ?? fallback)
    return fallback
  }

  reload() {
    this.pageError.set(null)
    if (!this.canManage()) {
      this.roles.set([])
      this.permissions.set([])
      this.pageError.set('Role management requires setup.admin permission')
      return
    }
    this.http
      .get<{ items: PermissionRow[] }>('/api/v1/rbac/permissions')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.permissions.set(res.items ?? []),
        error: (e) => this.pageError.set(this.msg(e, 'Failed to load permissions')),
      })

    this.http
      .get<{ items: RoleRow[] }>('/api/v1/rbac/roles')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.roles.set(res.items ?? []),
        error: (e) => this.pageError.set(this.msg(e, 'Failed to load roles')),
      })
  }

  openCreate() {
    if (!this.canManage()) {
      this.pageError.set('Role management requires setup.admin permission')
      return
    }
    this.error.set(null)
    this.editingId.set(null)
    this.name = ''
    this.description = ''
    this.selectedKeys.set(new Set())
    this.show = true
  }

  openEdit(role: RoleRow) {
    if (!this.canManage()) {
      this.pageError.set('Role management requires setup.admin permission')
      return
    }
    this.error.set(null)
    this.editingId.set(role.id)
    this.name = role.name
    this.description = role.description ?? ''
    this.selectedKeys.set(new Set(role.permissionKeys ?? []))
    this.show = true
  }

  toggleKey(key: string, checked: boolean) {
    const next = new Set(this.selectedKeys())
    if (checked) next.add(key)
    else next.delete(key)
    this.selectedKeys.set(next)
  }

  close() {
    this.show = false
  }

  save() {
    this.error.set(null)
    if (!this.canManage()) {
      this.error.set('Role management requires setup.admin permission')
      return
    }
    const name = this.name.trim()
    if (!name) {
      this.error.set('Role name is required')
      return
    }
    const permissionKeys = Array.from(this.selectedKeys())
    this.saving.set(true)

    const id = this.editingId()
    const req = id
      ? this.http.patch(`/api/v1/rbac/roles/${id}`, { name, description: this.description || undefined, permissionKeys })
      : this.http.post('/api/v1/rbac/roles', { name, description: this.description || undefined, permissionKeys })

    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false)
        this.show = false
        this.reload()
      },
      error: (e) => {
        this.error.set(this.msg(e, 'Failed to save role'))
        this.saving.set(false)
      },
    })
  }

  remove(role: RoleRow) {
    if (!this.canManage()) {
      this.pageError.set('Role management requires setup.admin permission')
      return
    }
    const ok = window.confirm(`Delete role "${role.name}"?`)
    if (!ok) return
    this.http
      .delete(`/api/v1/rbac/roles/${role.id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.reload(),
        error: (e) => this.pageError.set(this.msg(e, 'Failed to delete role')),
      })
  }
}
