import { NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { CheckboxModule } from 'primeng/checkbox'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { CustomerLearnDialogComponent } from './customer-learn-dialog.component'

type GroupRow = {
  id: string
  name: string
  head?: string | null
  rating?: string | null
  isActive: boolean
}

type GroupDetail = {
  id: string
  name: string
  rating?: string | null
  head?: string | null
  headEmail?: string | null
  headContactNo?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

type ClientInGroup = {
  id: string
  customerCode?: string | null
  legalName: string
  accountManager?: { id: string; name: string } | null
  updatedAt: string
  hrsSpent: string
  billingAmount: string
  debitNote: string
  receiptAmount: string
  tdsDeducted: string
  waivedOff: string
  creditNote: string
  outstanding: string
}

@Component({
  selector: 'app-customer-groups-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, CheckboxModule, DialogModule, DropdownModule, InputTextModule, TableModule, CustomerLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Customer · Customer Group</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-users text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Manage Customer Group</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-plus" label="New Customer" (click)="router.navigateByUrl('/app/customers/new')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-building" label="Customer(s)" (click)="router.navigateByUrl('/app/customers')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Import" (click)="router.navigateByUrl('/app/import/customers')"></button>
          <button
            pButton
            type="button"
            class="p-button-sm p-button-secondary"
            icon="pi pi-table"
            label="Customer Index"
            (click)="router.navigateByUrl('/app/customers/index')"
          ></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-th-large" label="Customer Matrix" (click)="router.navigateByUrl('/app/matrix')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4">
      <div class="col-span-12 lg:col-span-4">
        <div class="app-card px-4 py-3">
          <div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="app-section-title">Customer Group ({{ groups().length }})</div>
            </div>
            <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-plus" label="Add" (click)="openCreate()"></button>
          </div>

          <div class="mt-3 app-search">
            <span class="pi pi-search"></span>
            <input pInputText class="w-full" [(ngModel)]="q" placeholder="Search Customer Group..." />
          </div>

          <div class="mt-3 h-[560px] overflow-y-auto rounded-xl border border-slate-200/70 dark:border-slate-700/60">
            <button
              type="button"
              class="w-full text-left px-3 py-3 border-b border-slate-200/70 dark:border-slate-700/60 hover:bg-slate-50 dark:hover:bg-slate-900/40"
              *ngFor="let g of filteredGroups()"
              [class.bg-slate-50]="selectedGroupId() === g.id"
              (click)="selectGroup(g.id)"
            >
              <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {{ g.name }}
                    <span class="text-xs text-slate-500 dark:text-slate-400" *ngIf="g.head">({{ g.head }})</span>
                  </div>
                </div>
                <div class="app-mono text-xs text-slate-500 dark:text-slate-400" *ngIf="g.rating">{{ g.rating }}</div>
              </div>
            </button>

            <div *ngIf="!groupsLoading() && filteredGroups().length === 0" class="px-3 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No groups found.
            </div>
          </div>
        </div>
      </div>

      <div class="col-span-12 lg:col-span-8">
        <div class="app-card px-4 py-3">
          <div class="flex items-start justify-between gap-4">
            <div class="min-w-0">
              <div class="app-section-title">Group Details</div>
              <div class="mt-1 text-sm text-slate-600 dark:text-slate-300 truncate">{{ selectedGroup()?.name || 'Select a group' }}</div>
            </div>

            <div class="flex items-center gap-2">
              <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-pencil" label="Edit" (click)="openEdit()" [disabled]="!selectedGroupId()"></button>
              <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-trash" label="Delete" (click)="remove()" [disabled]="!selectedGroupId()"></button>
            </div>
          </div>

          <div *ngIf="groupError()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ groupError() }}</div>

          <div *ngIf="selectedGroup() as g" class="mt-4 grid grid-cols-12 gap-2">
            <div class="col-span-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Group Name</div>
            <div class="col-span-8 text-sm text-slate-900 dark:text-slate-100">{{ g.name }}</div>

            <div class="col-span-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Group Rating</div>
            <div class="col-span-8 text-sm text-slate-900 dark:text-slate-100">{{ g.rating || '—' }}</div>

            <div class="col-span-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Group Head</div>
            <div class="col-span-8 text-sm text-slate-900 dark:text-slate-100">{{ g.head || '—' }}</div>

            <div class="col-span-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Group Head Email</div>
            <div class="col-span-8 text-sm text-slate-900 dark:text-slate-100">{{ g.headEmail || '—' }}</div>

            <div class="col-span-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Group Head Contact No</div>
            <div class="col-span-8 text-sm text-slate-900 dark:text-slate-100">{{ g.headContactNo || '—' }}</div>

            <div class="col-span-4 text-sm font-semibold text-slate-700 dark:text-slate-200">Is Active</div>
            <div class="col-span-8 text-sm text-slate-900 dark:text-slate-100">{{ g.isActive ? 'Yes' : 'No' }}</div>
          </div>

          <div class="mt-6 border-t border-slate-200/70 dark:border-slate-700/60 pt-4">
            <div class="flex items-center justify-between gap-3">
              <div class="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                Clients under {{ selectedGroup()?.name || '—' }}
              </div>
              <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Export" (click)="exportCsv()" [disabled]="clients().length === 0"></button>
            </div>

            <div *ngIf="clientsError()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ clientsError() }}</div>

            <div class="mt-3">
              <p-table [value]="clients()" styleClass="p-datatable-sm">
                <ng-template pTemplate="header">
                  <tr>
                    <th class="w-[60px]">#</th>
                    <th class="w-[140px]">Customer Code</th>
                    <th>Name of Business</th>
                    <th class="w-[200px]">Account Manager</th>
                    <th class="w-[110px]" style="text-align:right">Hrs spent</th>
                    <th class="w-[130px]" style="text-align:right">Billing amount</th>
                    <th class="w-[130px]" style="text-align:right">Debit Note</th>
                    <th class="w-[130px]" style="text-align:right">Receipt Amount</th>
                    <th class="w-[130px]" style="text-align:right">TDS Deducted</th>
                    <th class="w-[130px]" style="text-align:right">Waived off</th>
                    <th class="w-[130px]" style="text-align:right">Credit Note</th>
                    <th class="w-[130px]" style="text-align:right">Outstanding</th>
                  </tr>
                </ng-template>
                <ng-template pTemplate="body" let-row let-i="rowIndex">
                  <tr>
                    <td class="app-mono text-xs text-slate-500 dark:text-slate-400">{{ i + 1 }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.customerCode || '—' }}</td>
                    <td class="text-sm text-slate-900 dark:text-slate-100">{{ row.legalName }}</td>
                    <td class="text-sm text-slate-700 dark:text-slate-200">{{ row.accountManager?.name || '—' }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.hrsSpent }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.billingAmount }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.debitNote }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.receiptAmount }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.tdsDeducted }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.waivedOff }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.creditNote }}</td>
                    <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.outstanding }}</td>
                  </tr>
                </ng-template>
              </p-table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <p-dialog [(visible)]="formVisible" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: '640px' }">
      <ng-template pTemplate="header">
        <div class="text-base font-semibold text-slate-900 dark:text-slate-100">{{ editingId() ? 'Edit Group' : 'Add Group' }}</div>
      </ng-template>

      <div class="grid grid-cols-12 gap-4">
        <div class="col-span-12">
          <div class="text-xs text-slate-500 dark:text-slate-400">Group Name *</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="formName" />
        </div>

        <div class="col-span-12 md:col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Group Rating</div>
          <p-dropdown
            class="block mt-1"
            styleClass="w-full"
            [options]="ratingOptions"
            [(ngModel)]="formRating"
            optionLabel="label"
            optionValue="value"
            placeholder="Select"
            appendTo="body"
          ></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-8">
          <div class="text-xs text-slate-500 dark:text-slate-400">Group Head</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="formHead" placeholder="e.g. HO" />
        </div>

        <div class="col-span-12">
          <div class="text-xs text-slate-500 dark:text-slate-400">Group Head Email</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="formHeadEmail" />
        </div>

        <div class="col-span-12">
          <div class="text-xs text-slate-500 dark:text-slate-400">Group Head Contact No</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="formHeadContactNo" maxlength="10" (keypress)="validatePhone($event)" />
        </div>

        <div class="col-span-12">
          <label class="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <p-checkbox [(ngModel)]="formIsActive" [binary]="true"></p-checkbox>
            <span>Is Active</span>
          </label>
        </div>
      </div>

      <div *ngIf="formError()" class="mt-3 text-sm text-red-700 dark:text-red-300">{{ formError() }}</div>

      <ng-template pTemplate="footer">
        <button pButton type="button" class="p-button-sm p-button-secondary" label="Cancel" (click)="formVisible = false" [disabled]="saving()"></button>
        <button pButton type="button" class="p-button-sm" label="Save" (click)="save()" [disabled]="saving()"></button>
      </ng-template>
    </p-dialog>

    <app-customer-learn-dialog [(visible)]="learnVisible"></app-customer-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerGroupsPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  q = ''
  readonly groups = signal<GroupRow[]>([])
  readonly groupsLoading = signal(false)

  readonly selectedGroupId = signal<string | null>(null)
  readonly selectedGroup = signal<GroupDetail | null>(null)
  readonly groupError = signal<string | null>(null)

  readonly clients = signal<ClientInGroup[]>([])
  readonly clientsError = signal<string | null>(null)

  learnVisible = false

  formVisible = false
  readonly editingId = signal<string | null>(null)
  formName = ''
  formRating: string | null = null
  formHead = ''
  formHeadEmail = ''
  formHeadContactNo = ''
  formIsActive = true
  readonly formError = signal<string | null>(null)
  readonly saving = signal(false)

  readonly ratingOptions = [
    { label: 'A', value: 'A' },
    { label: 'B', value: 'B' },
    { label: 'C', value: 'C' },
    { label: 'D', value: 'D' },
  ]

  readonly filteredGroups = computed(() => {
    const q = this.q.trim().toLowerCase()
    const items = this.groups()
    if (!q) return items
    return items.filter((g) => `${g.name} ${g.head ?? ''}`.toLowerCase().includes(q))
  })

  constructor() {
    this.reloadGroups()
  }

  private msg(e: any, fallback: string) {
    const m = e?.error?.message
    if (typeof m === 'string') return m
    if (Array.isArray(m)) return String(m[0] ?? fallback)
    return fallback
  }

  reloadGroups() {
    this.groupsLoading.set(true)
    this.http
      .get<{ items: GroupRow[] }>('/api/v1/clients/groups')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          const items = res.items ?? []
          this.groups.set(items)
          this.groupsLoading.set(false)
          if (items.length && !this.selectedGroupId()) this.selectGroup(items[0].id)
          if (!items.length) {
            this.selectedGroupId.set(null)
            this.selectedGroup.set(null)
            this.clients.set([])
          }
        },
        error: (e) => {
          this.groupsLoading.set(false)
          this.groupError.set(this.msg(e, 'Failed to load groups'))
        },
      })
  }

  selectGroup(id: string) {
    if (this.selectedGroupId() === id) return
    this.selectedGroupId.set(id)
    this.groupError.set(null)
    this.clientsError.set(null)

    this.http
      .get<GroupDetail>(`/api/v1/clients/groups/${id}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.selectedGroup.set(res),
        error: (e) => this.groupError.set(this.msg(e, 'Failed to load group')),
      })

    this.http
      .get<{ items: ClientInGroup[] }>(`/api/v1/clients/groups/${id}/clients`, { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.clients.set(res.items ?? []),
        error: (e) => this.clientsError.set(this.msg(e, 'Failed to load clients')),
      })
  }

  openCreate() {
    this.formError.set(null)
    this.editingId.set(null)
    this.formName = ''
    this.formRating = null
    this.formHead = ''
    this.formHeadEmail = ''
    this.formHeadContactNo = ''
    this.formIsActive = true
    this.formVisible = true
  }

  openEdit() {
    const g = this.selectedGroup()
    if (!g) return
    this.formError.set(null)
    this.editingId.set(g.id)
    this.formName = g.name
    this.formRating = g.rating ?? null
    this.formHead = g.head ?? ''
    this.formHeadEmail = g.headEmail ?? ''
    this.formHeadContactNo = g.headContactNo ?? ''
    this.formIsActive = !!g.isActive
    this.formVisible = true
  }

  save() {
    this.formError.set(null)
    const name = this.formName.trim()
    if (!name) {
      this.formError.set('Group name is required')
      return
    }
    this.saving.set(true)
    const payload = {
      name,
      rating: this.formRating || undefined,
      head: this.formHead.trim() || undefined,
      headEmail: this.formHeadEmail.trim() || undefined,
      headContactNo: this.formHeadContactNo.trim() || undefined,
      isActive: this.formIsActive,
    }

    const id = this.editingId()
    const req = id ? this.http.patch(`/api/v1/clients/groups/${id}`, payload) : this.http.post('/api/v1/clients/groups', payload)
    req.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res: any) => {
        const nextId = id ?? String(res?.id ?? '')
        this.saving.set(false)
        this.formVisible = false
        this.reloadGroups()
        if (nextId) this.selectGroup(nextId)
      },
      error: (e) => {
        this.saving.set(false)
        this.formError.set(this.msg(e, 'Failed to save group'))
      },
    })
  }

  remove() {
    const id = this.selectedGroupId()
    if (!id) return
    this.http
      .post(`/api/v1/clients/groups/${id}/delete`, {})
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.selectedGroupId.set(null)
          this.selectedGroup.set(null)
          this.clients.set([])
          this.reloadGroups()
        },
        error: (e) => this.groupError.set(this.msg(e, 'Failed to delete group')),
      })
  }

  exportCsv() {
    const name = (this.selectedGroup()?.name ?? 'group').replaceAll(/[^a-z0-9_-]+/gi, '_')
    const rows = this.clients()
    const header = [
      'Customer Code',
      'Name of Business',
      'Account Manager',
      'Hrs spent',
      'Billing amount',
      'Debit Note',
      'Receipt Amount',
      'TDS Deducted',
      'Waived off',
      'Credit Note',
      'Outstanding',
    ]
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.customerCode ?? '',
          r.legalName ?? '',
          r.accountManager?.name ?? '',
          r.hrsSpent ?? '0',
          r.billingAmount ?? '0',
          r.debitNote ?? '0',
          r.receiptAmount ?? '0',
          r.tdsDeducted ?? '0',
          r.waivedOff ?? '0',
          r.creditNote ?? '0',
          r.outstanding ?? '0',
        ]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(','),
      ),
    ].join('\n')

    const blob = new Blob([lines], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `clients_under_${name}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  validatePhone(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault()
    }
  }

  noop() {}
}
