import { NgIf, NgFor } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { MultiSelectModule } from 'primeng/multiselect'
import { firstValueFrom } from 'rxjs'

type RoleRow = { id: string; name: string; description?: string | null }
type UserPick = { id: string; name: string; email: string; designation?: string | null }
type UserDetails = {
  id: string
  email: string
  orgEmail?: string | null
  name: string
  status: string
  canLogin: boolean
  phone?: string | null
  designation?: string | null
  employeeCode?: string | null
  gender?: string | null
  ctcPerHour?: any
  billablePerHour?: any
  joinedAt?: string | null
  leftAt?: string | null
  referredBy?: string | null
  photoPath?: string | null
  addressProofPath?: string | null
  reportingToId?: string | null
  workingUnderId?: string | null
  leadHandler: boolean
  onlyAssignedCustomers: boolean
  billingRegisterAssignedOnly: boolean
  roleIds: string[]
}

@Component({
  selector: 'app-user-edit-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, CheckboxModule, DialogModule, DropdownModule, InputTextModule, MultiSelectModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Users</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Edit User</div>
        </div>
        <div class="flex items-center gap-2">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-key" label="Reset password" (click)="showReset.set(true)"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-trash" label="Delete" (click)="confirmDelete()"></button>
          <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-arrow-left" label="Back" (click)="router.navigateByUrl('/app/users')"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3" *ngIf="data() as u">
      <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Personal Information</div>
      <div class="mt-3 grid grid-cols-12 gap-3">
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Name</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="name" />
        </div>
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Email</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="email" />
        </div>
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Organization Email</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="orgEmail" />
        </div>
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Contact No.</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="phone" maxlength="10" (keypress)="validatePhone($event)" />
        </div>
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Employee Code</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="employeeCode" />
        </div>
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Gender</div>
          <p-dropdown
            class="block mt-1"
            styleClass="w-full"
            [options]="genderOptions"
            [(ngModel)]="gender"
            optionLabel="label"
            optionValue="value"
            placeholder="Choose Gender"
            appendTo="body"
          ></p-dropdown>
        </div>
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">CTC/Hrs.</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="ctcPerHour" />
        </div>
        <div class="col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Billable/Hrs.</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="billablePerHour" />
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4" *ngIf="data()">
      <div class="col-span-6 app-card px-4 py-3">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Designation & Reporting</div>
        <div class="mt-3 grid grid-cols-12 gap-3">
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Designation</div>
            <input pInputText class="w-full mt-1" [(ngModel)]="designation" placeholder="Designation" />
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Working Under</div>
            <p-dropdown
              class="block mt-1"
              styleClass="w-full"
              [options]="users()"
              [(ngModel)]="workingUnderId"
              optionLabel="name"
              optionValue="id"
              placeholder="Choose"
              [filter]="true"
              filterBy="name"
              appendTo="body"
            ></p-dropdown>
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Reporting To</div>
            <p-dropdown
              class="block mt-1"
              styleClass="w-full"
              [options]="users()"
              [(ngModel)]="reportingToId"
              optionLabel="name"
              optionValue="id"
              placeholder="Reporting To"
              [filter]="true"
              filterBy="name"
              appendTo="body"
            ></p-dropdown>
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Date of Joining</div>
            <input pInputText class="w-full mt-1" type="date" [(ngModel)]="joinedAt" />
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Date of Leaving</div>
            <input pInputText class="w-full mt-1" type="date" [(ngModel)]="leftAt" />
          </div>
          <div class="col-span-12">
            <div class="text-xs text-slate-500 dark:text-slate-400">Referred by</div>
            <input pInputText class="w-full mt-1" [(ngModel)]="referredBy" />
          </div>
        </div>
      </div>

      <div class="col-span-6 app-card px-4 py-3">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Login, Roles & Permissions</div>
        <div class="mt-3 grid grid-cols-12 gap-3 items-start">
          <div class="col-span-6 space-y-3">
            <div class="flex items-center gap-3">
              <p-checkbox [(ngModel)]="canLogin" [binary]="true"></p-checkbox>
              <div class="text-sm text-slate-700 dark:text-slate-200">Enable Login Access</div>
            </div>
            <div class="flex items-center gap-3">
              <p-checkbox [(ngModel)]="isActive" [binary]="true"></p-checkbox>
              <div class="text-sm text-slate-700 dark:text-slate-200">Activate User</div>
            </div>
            <div class="flex items-center gap-3">
              <p-checkbox [(ngModel)]="leadHandler" [binary]="true"></p-checkbox>
              <div class="text-sm text-slate-700 dark:text-slate-200">Lead Handler</div>
            </div>
          </div>

          <div class="col-span-6 space-y-3">
            <div class="flex items-center gap-3">
              <p-checkbox [(ngModel)]="onlyAssignedCustomers" [binary]="true"></p-checkbox>
              <div class="text-sm text-slate-700 dark:text-slate-200">Show only assigned customer list</div>
            </div>
            <div class="flex items-center gap-3">
              <p-checkbox [(ngModel)]="billingRegisterAssignedOnly" [binary]="true"></p-checkbox>
              <div class="text-sm text-slate-700 dark:text-slate-200">Show billing register of assigned customers only</div>
            </div>
          </div>
        </div>

        <div class="mt-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Roles</div>
          <p-multiSelect
            class="block mt-1"
            styleClass="w-full"
            [options]="roles()"
            [(ngModel)]="roleIds"
            optionLabel="name"
            optionValue="id"
            appendTo="body"
          >
            <ng-template let-items pTemplate="selectedItems">
              <div class="flex flex-wrap gap-1 items-center min-h-[24px]">
                <div *ngFor="let roleId of items" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-semibold">
                  <span>{{ getRoleName(roleId) }}</span>
                  <span class="pi pi-times cursor-pointer hover:text-indigo-900 transition text-[9px]" (click)="removeRole(roleId); $event.stopPropagation()"></span>
                </div>
                <div *ngIf="!items || items.length === 0" class="text-slate-400 text-sm">Select roles</div>
              </div>
            </ng-template>
          </p-multiSelect>
        </div>

        <div class="mt-4 grid grid-cols-12 gap-3">
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Photo</div>
            <input class="w-full mt-1" type="file" accept="image/*" (change)="onPhotoChange($event)" />
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Address Proof</div>
            <input class="w-full mt-1" type="file" accept="image/*" (change)="onAddressProofChange($event)" />
          </div>
        </div>

        <div class="mt-6 flex items-center gap-2">
          <button pButton type="button" class="p-button-sm" label="Save" (click)="save()" [disabled]="saving()"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="router.navigateByUrl('/app/users')"></button>
        </div>

        <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ error() }}</div>
        <div *ngIf="pwdOk()" class="mt-3 text-sm text-emerald-700 dark:text-emerald-300">Password updated</div>
      </div>
    </div>

    <p-dialog [(visible)]="successVisible" [modal]="true" [draggable]="false" [resizable]="false" [closable]="false" [style]="{ width: '400px' }">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Success</div>
      </ng-template>
      <div class="text-sm text-slate-700 dark:text-slate-200">User updated successfully!</div>
      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-sm" label="OK" (click)="successVisible.set(false)"></button>
      </ng-template>
    </p-dialog>

    <p-dialog [(visible)]="showReset" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: '460px' }">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Reset password</div>
      </ng-template>
      <div>
        <div class="text-xs text-slate-500 dark:text-slate-400">New password</div>
        <input pInputText class="w-full mt-1" [(ngModel)]="newPassword" type="password" />
      </div>
      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="showReset.set(false)"></button>
        <button pButton type="button" class="p-button-sm" label="Update" (click)="resetPassword()" [disabled]="!newPassword.trim()"></button>
      </ng-template>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserEditPageComponent {
  private readonly http = inject(HttpClient)
  private readonly route = inject(ActivatedRoute)
  private readonly destroyRef = inject(DestroyRef)
  readonly router = inject(Router)

  readonly users = signal<UserPick[]>([])
  readonly roles = signal<RoleRow[]>([])
  readonly data = signal<UserDetails | null>(null)

  name = ''
  email = ''
  orgEmail = ''
  phone = ''
  employeeCode = ''
  designation = ''
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null = null
  ctcPerHour = ''
  billablePerHour = ''
  joinedAt = ''
  leftAt = ''
  referredBy = ''
  photoFile: File | null = null
  addressProofFile: File | null = null
  reportingToId: string | null = null
  workingUnderId: string | null = null

  canLogin = true
  isActive = true
  leadHandler = false
  onlyAssignedCustomers = false
  billingRegisterAssignedOnly = false
  roleIds: string[] = []

  readonly saving = signal(false)
  readonly error = signal<string | null>(null)
  readonly ok = signal(false)
  readonly successVisible = signal(false)

  readonly showReset = signal(false)
  newPassword = ''
  readonly pwdOk = signal(false)

  readonly genderOptions = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
    { label: 'Other', value: 'OTHER' },
  ]

  constructor() {
    const id = String(this.route.snapshot.paramMap.get('id') ?? '')
    this.http
      .get<{ items: UserPick[] }>('/api/v1/users', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items ?? []))

    this.http
      .get<{ items: RoleRow[] }>('/api/v1/rbac/roles')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.roles.set(res.items ?? []))

    this.http
      .get<UserDetails>(`/api/v1/users/${id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((u) => {
        this.data.set(u)
        this.name = u.name
        this.email = u.email
        this.orgEmail = (u as any).orgEmail ?? ''
        this.phone = u.phone ?? ''
        this.employeeCode = u.employeeCode ?? ''
        this.designation = u.designation ?? ''
        this.gender = (u as any).gender ?? null
        this.ctcPerHour = (u as any).ctcPerHour ? String((u as any).ctcPerHour) : ''
        this.billablePerHour = (u as any).billablePerHour ? String((u as any).billablePerHour) : ''
        this.joinedAt = u.joinedAt ? String(u.joinedAt).slice(0, 10) : ''
        this.leftAt = u.leftAt ? String(u.leftAt).slice(0, 10) : ''
        this.referredBy = (u as any).referredBy ?? ''
        this.reportingToId = u.reportingToId ?? null
        this.workingUnderId = u.workingUnderId ?? null
        this.canLogin = !!u.canLogin
        this.isActive = u.status === 'ACTIVE'
        this.leadHandler = !!u.leadHandler
        this.onlyAssignedCustomers = !!u.onlyAssignedCustomers
        this.billingRegisterAssignedOnly = !!u.billingRegisterAssignedOnly
        this.roleIds = Array.isArray(u.roleIds) ? u.roleIds : []
      })
  }

  save() {
    const u = this.data()
    if (!u) return
    this.error.set(null)
    this.ok.set(false)
    this.saving.set(true)

    this.http
      .patch(`/api/v1/users/${u.id}`, {
        name: this.name.trim(),
        email: this.email.trim(),
        orgEmail: this.orgEmail.trim() || undefined,
        phone: this.phone || undefined,
        employeeCode: this.employeeCode || undefined,
        designation: this.designation || undefined,
        gender: this.gender || undefined,
        ctcPerHour: this.ctcPerHour.trim() || undefined,
        billablePerHour: this.billablePerHour.trim() || undefined,
        joinedAt: this.joinedAt ? new Date(this.joinedAt).toISOString() : null,
        leftAt: this.leftAt ? new Date(this.leftAt).toISOString() : null,
        referredBy: this.referredBy.trim() || undefined,
        reportingToId: this.reportingToId || null,
        workingUnderId: this.workingUnderId || null,
        canLogin: this.canLogin,
        status: this.isActive ? 'ACTIVE' : 'DISABLED',
        leadHandler: this.leadHandler,
        onlyAssignedCustomers: this.onlyAssignedCustomers,
        billingRegisterAssignedOnly: this.billingRegisterAssignedOnly,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.http
            .patch(`/api/v1/users/${u.id}/roles`, { roleIds: this.roleIds })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: (res: any) => {
                const uploads: Array<Promise<any>> = []
                if (this.photoFile) {
                  const fd = new FormData()
                  fd.append('file', this.photoFile)
                  uploads.push(firstValueFrom(this.http.post(`/api/v1/users/${u.id}/photo`, fd)))
                }
                if (this.addressProofFile) {
                  const fd = new FormData()
                  fd.append('file', this.addressProofFile)
                  uploads.push(firstValueFrom(this.http.post(`/api/v1/users/${u.id}/address-proof`, fd)))
                }
                Promise.allSettled(uploads).then(() => {
                  this.data.set(res)
                  this.successVisible.set(true)
                  this.saving.set(false)
                })
              },
              error: (e) => {
                const m = e?.error?.message
                const msg = Array.isArray(m) ? m.join(', ') : typeof m === 'string' ? m : 'Failed to update roles'
                this.error.set(msg)
                this.saving.set(false)
              },
            })
        },
        error: (e) => {
          const m = e?.error?.message
          const msg = Array.isArray(m) ? m.join(', ') : typeof m === 'string' ? m : 'Failed to update user'
          this.error.set(msg)
          this.saving.set(false)
        },
      })
  }

  resetPassword() {
    const u = this.data()
    if (!u) return
    const pwd = this.newPassword.trim()
    if (!pwd) return
    this.ok.set(false)
    this.pwdOk.set(false)
    this.error.set(null)
    this.http
      .post(`/api/v1/users/${u.id}/reset-password`, { password: pwd })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.newPassword = ''
          this.showReset.set(false)
          this.pwdOk.set(true)
        },
        error: (e) => {
          const m = e?.error?.message
          this.error.set(typeof m === 'string' ? m : 'Failed to reset password')
        },
      })
  }

  confirmDelete() {
    const u = this.data()
    if (!u) return
    this.http
      .delete(`/api/v1/users/${u.id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.router.navigateByUrl('/app/users'))
  }

  getRoleName(id: string) {
    return this.roles().find(r => r.id === id)?.name || id
  }

  removeRole(id: string) {
    this.roleIds = this.roleIds.filter(rid => rid !== id)
  }

  onPhotoChange(event: Event) {
    const input = event.target as HTMLInputElement
    this.photoFile = input.files?.[0] ?? null
  }

  onAddressProofChange(event: Event) {
    const input = event.target as HTMLInputElement
    this.addressProofFile = input.files?.[0] ?? null
  }

  validatePhone(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault()
    }
  }
}
