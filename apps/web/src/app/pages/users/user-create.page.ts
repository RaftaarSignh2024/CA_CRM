import { NgIf, NgFor } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { MultiSelectModule } from 'primeng/multiselect'
import { firstValueFrom } from 'rxjs'

type UserPick = { id: string; name: string; email: string; designation?: string | null }
type RoleRow = { id: string; name: string }

@Component({
  selector: 'app-user-create-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, CheckboxModule, DialogModule, DropdownModule, InputTextModule, MultiSelectModule],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Users</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Create User</div>
        </div>
        <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-arrow-left" label="Back" (click)="router.navigateByUrl('/app/users')"></button>
      </div>
    </div>

    <div *ngIf="error()" class="mt-3 app-card px-4 py-3 border border-red-200/70 dark:border-red-900/40">
      <div class="text-sm text-red-700 dark:text-red-300">{{ error() }}</div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Personal Information</div>
      <div class="mt-3 grid grid-cols-12 gap-3">
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">First Name</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="firstName" />
        </div>
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Last Name</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="lastName" />
        </div>
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Email</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="email" />
        </div>
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Organization Email</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="orgEmail" />
        </div>
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Contact No.</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="phone" maxlength="10" (keypress)="validatePhone($event)" />
        </div>
        <div class="col-span-3">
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
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Employee Code</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="employeeCode" />
        </div>
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">CTC/Hrs.</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="ctcPerHour" />
        </div>
        <div class="col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Billable/Hrs.</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="billablePerHour" />
        </div>
        <div class="col-span-6">
          <div class="text-xs text-slate-500 dark:text-slate-400">Photo</div>
          <input class="w-full mt-1" type="file" accept="image/*" (change)="onPhotoChange($event)" />
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-6 app-card px-4 py-3">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Joining Details</div>
        <div class="mt-3 grid grid-cols-12 gap-3">
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Date of Joining</div>
            <input pInputText class="w-full mt-1" type="date" [(ngModel)]="joinedAt" />
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Date of Leaving</div>
            <input pInputText class="w-full mt-1" type="date" [(ngModel)]="leftAt" />
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Referred by</div>
            <input pInputText class="w-full mt-1" [(ngModel)]="referredBy" />
          </div>
          <div class="col-span-6">
            <div class="text-xs text-slate-500 dark:text-slate-400">Address Proof</div>
            <input class="w-full mt-1" type="file" accept="image/*" (change)="onAddressProofChange($event)" />
          </div>
        </div>
      </div>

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
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Login & Permissions</div>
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
          <div class="grid grid-cols-12 gap-3 items-end">
            <div class="col-span-8">
              <div class="text-xs text-slate-500 dark:text-slate-400">Copy Permission from other user(s)</div>
              <p-dropdown
                class="block mt-1"
                styleClass="w-full"
                [options]="users()"
                [(ngModel)]="copyFromId"
                optionLabel="name"
                optionValue="id"
                placeholder="--Select--"
                [filter]="true"
                filterBy="name"
                appendTo="body"
                (onChange)="copyFrom()"
              ></p-dropdown>
            </div>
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

      <div class="mt-6 flex items-center gap-2">
        <button pButton type="button" class="p-button-sm" label="Submit" (click)="submit()" [disabled]="saving()"></button>
        <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="router.navigateByUrl('/app/users')"></button>
      </div>

      <div *ngIf="error()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ error() }}</div>

      <div *ngIf="tempPassword()" class="mt-4 rounded-lg border border-slate-200/70 dark:border-slate-700/60 px-3 py-2">
        <div class="text-xs text-slate-500 dark:text-slate-400">Temporary password</div>
        <div class="app-mono text-sm text-slate-900 dark:text-slate-100">{{ tempPassword() }}</div>
      </div>
    </div>

    <p-dialog [(visible)]="successVisible" [modal]="true" [draggable]="false" [resizable]="false" [closable]="false" [style]="{ width: '520px' }">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">Success</div>
      </ng-template>

      <div class="text-sm text-slate-700 dark:text-slate-200">{{ successMessage() }}</div>

      <div *ngIf="tempPassword()" class="mt-3 rounded-lg border border-slate-200/70 dark:border-slate-700/60 px-3 py-2">
        <div class="text-xs text-slate-500 dark:text-slate-400">Temporary password</div>
        <div class="app-mono text-sm text-slate-900 dark:text-slate-100">{{ tempPassword() }}</div>
      </div>

      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-sm" label="Go to Users" (click)="goToUsers()"></button>
      </ng-template>
    </p-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserCreatePageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly users = signal<UserPick[]>([])
  readonly roles = signal<RoleRow[]>([])

  firstName = ''
  lastName = ''
  email = ''
  orgEmail = ''
  phone = ''
  employeeCode = ''
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null = null
  ctcPerHour = ''
  billablePerHour = ''
  photoFile: File | null = null
  joinedAt = ''
  leftAt = ''
  referredBy = ''
  addressProofFile: File | null = null
  designation = ''
  reportingToId: string | null = null
  workingUnderId: string | null = null

  canLogin = true
  isActive = true
  leadHandler = false
  onlyAssignedCustomers = false
  billingRegisterAssignedOnly = false

  copyFromId: string | null = null
  roleIds: string[] = []

  readonly genderOptions = [
    { label: 'Male', value: 'MALE' },
    { label: 'Female', value: 'FEMALE' },
    { label: 'Other', value: 'OTHER' },
  ]

  readonly saving = signal(false)
  readonly error = signal<string | null>(null)
  readonly tempPassword = signal<string | null>(null)
  readonly successVisible = signal(false)
  readonly successMessage = signal('User created successfully')

  constructor() {
    this.http
      .get<{ items: UserPick[] }>('/api/v1/users', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.users.set(res.items))

    this.http
      .get<{ items: RoleRow[] }>('/api/v1/rbac/roles')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.roles.set(res.items ?? []))

    this.http
      .get<{ code: string }>('/api/v1/users/employee-code/next')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        if (!this.employeeCode.trim()) this.employeeCode = res.code
      })
  }

  copyFrom() {
    const id = this.copyFromId
    if (!id) return
    this.http
      .get<any>(`/api/v1/users/${id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((u) => {
        this.canLogin = !!u.canLogin
        this.isActive = u.status === 'ACTIVE'
        this.leadHandler = !!u.leadHandler
        this.onlyAssignedCustomers = !!u.onlyAssignedCustomers
        this.billingRegisterAssignedOnly = !!u.billingRegisterAssignedOnly
        this.roleIds = Array.isArray(u.roleIds) ? u.roleIds : []
      })
  }

  submit() {
    this.error.set(null)
    this.tempPassword.set(null)
    const name = `${this.firstName} ${this.lastName}`.trim()
    if (!name || !this.email.trim()) {
      this.fail('Name and email are required')
      return
    }
    if (!this.employeeCode.trim()) {
      this.fail('Employee code is required')
      return
    }
    if (!this.photoFile) {
      this.fail('Photo is required')
      return
    }
    if (!this.addressProofFile) {
      this.fail('Address proof is required')
      return
    }

    this.saving.set(true)
    this.http
      .post<any>('/api/v1/users', {
        name,
        email: this.email.trim(),
        orgEmail: this.orgEmail.trim() || undefined,
        phone: this.phone || undefined,
        designation: this.designation || undefined,
        employeeCode: this.employeeCode || undefined,
        gender: this.gender || undefined,
        ctcPerHour: this.ctcPerHour.trim() || undefined,
        billablePerHour: this.billablePerHour.trim() || undefined,
        joinedAt: this.joinedAt ? new Date(this.joinedAt).toISOString() : undefined,
        leftAt: this.leftAt ? new Date(this.leftAt).toISOString() : undefined,
        referredBy: this.referredBy.trim() || undefined,
        reportingToId: this.reportingToId || undefined,
        workingUnderId: this.workingUnderId || undefined,
        canLogin: this.canLogin,
        status: this.isActive ? 'ACTIVE' : 'DISABLED',
        leadHandler: this.leadHandler,
        onlyAssignedCustomers: this.onlyAssignedCustomers,
        billingRegisterAssignedOnly: this.billingRegisterAssignedOnly,
        roleIds: this.roleIds,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const id = String(res?.id ?? '')
          if (!id) {
            this.saving.set(false)
            this.successMessage.set('User created successfully')
            this.successVisible.set(true)
            return
          }

          const uploads: Array<Promise<any>> = []
          if (this.photoFile) {
            const fd = new FormData()
            fd.append('file', this.photoFile)
            uploads.push(firstValueFrom(this.http.post(`/api/v1/users/${id}/photo`, fd)))
          }
          if (this.addressProofFile) {
            const fd = new FormData()
            fd.append('file', this.addressProofFile)
            uploads.push(firstValueFrom(this.http.post(`/api/v1/users/${id}/address-proof`, fd)))
          }

          Promise.race([
            Promise.allSettled(uploads),
            new Promise((resolve) => setTimeout(resolve, 8000)),
          ]).then(() => {
            this.saving.set(false)
            if (res?.tempPassword) this.tempPassword.set(String(res.tempPassword))
            this.successMessage.set('User created successfully')
            this.successVisible.set(true)
            setTimeout(() => this.goToUsers(), 1200)
          })
        },
        error: (e) => {
          const m = e?.error?.message
          const msg = Array.isArray(m) ? m.join(', ') : typeof m === 'string' ? m : 'Failed to create user'
          this.fail(msg)
          this.saving.set(false)
        },
      })
  }

  goToUsers() {
    this.successVisible.set(false)
    this.router.navigateByUrl('/app/users')
  }

  private fail(message: string) {
    this.error.set(message)
    const scroller = document.querySelector('main .app-scrollbar-hide') as HTMLElement | null
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' })
  }

  getRoleName(id: string) {
    return this.roles().find(r => r.id === id)?.name || id
  }

  removeRole(id: string) {
    this.roleIds = this.roleIds.filter(rid => rid !== id)
  }

  onPhotoChange(event: Event) {
    const input = event.target as HTMLInputElement
    const f = input.files?.[0] ?? null
    this.photoFile = f
  }

  onAddressProofChange(event: Event) {
    const input = event.target as HTMLInputElement
    const f = input.files?.[0] ?? null
    this.addressProofFile = f
  }

  validatePhone(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault()
    }
  }
}
