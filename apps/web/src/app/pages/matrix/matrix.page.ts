import { NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { CustomerLearnDialogComponent } from '../customers/customer-learn-dialog.component'

type GroupPick = { id: string; name: string }
type DeptPick = { id: string; name: string }

type MatrixClient = { id: string; customerCode?: string | null; legalName: string; contactPerson?: string | null }
type MatrixService = { id: string; code: string; name: string; periodicity?: string | null }
type MatrixEntry = { clientId: string; serviceId: string; isActive: boolean; dueRule?: string | null }

type GridResponse = {
  page: number
  pageSize: number
  totalClients: number
  totalPages: number
  services: MatrixService[]
  clients: MatrixClient[]
  entries: MatrixEntry[]
}

@Component({
  selector: 'app-matrix-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, DropdownModule, InputTextModule, CustomerLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="min-w-0">
          <div class="text-xs text-slate-500 dark:text-slate-400">Customer Matrix</div>
          <div class="mt-1 flex items-center gap-2">
            <span class="pi pi-list text-slate-500 dark:text-slate-400"></span>
            <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Customer Matrix</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-plus" label="Add Customer" (click)="router.navigateByUrl('/app/customers/new')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-users" label="Customer Group" (click)="router.navigateByUrl('/app/customers/groups')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-download" label="Import" (click)="router.navigateByUrl('/app/import/customers')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-table" label="Customer Index" (click)="router.navigateByUrl('/app/customers/index')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-building" label="Customer" (click)="router.navigateByUrl('/app/customers')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="grid grid-cols-12 gap-4 items-end">
        <div class="col-span-12 md:col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Customer Group</div>
          <p-dropdown
            class="block mt-1"
            styleClass="w-full"
            [options]="groupOptions()"
            [(ngModel)]="groupId"
            optionLabel="name"
            optionValue="id"
            appendTo="body"
          ></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-3">
          <div class="text-xs text-slate-500 dark:text-slate-400">Department</div>
          <p-dropdown
            class="block mt-1"
            styleClass="w-full"
            [options]="departmentOptions()"
            [(ngModel)]="departmentId"
            optionLabel="name"
            optionValue="id"
            appendTo="body"
          ></p-dropdown>
        </div>

        <div class="col-span-12 md:col-span-4">
          <div class="text-xs text-slate-500 dark:text-slate-400">Search</div>
          <input pInputText class="w-full mt-1" [(ngModel)]="q" placeholder="Enter Customer/Company to be search" (keydown.enter)="find()" />
        </div>

        <div class="col-span-12 md:col-span-2 flex items-center justify-end gap-2">
          <button pButton type="button" class="p-button-sm w-full md:w-auto" label="Find" (click)="find()" [disabled]="loading()"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary w-full md:w-auto" icon="pi pi-download" label="Download" (click)="download()" [disabled]="loading()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="text-sm text-slate-600 dark:text-slate-300">Recurring Work Categories with due dates</div>

        <div class="flex items-center gap-2">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-upload" label="Import" (click)="router.navigateByUrl('/app/import/customers')"></button>

          <div class="flex items-center gap-2">
            <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-angle-double-left" (click)="goTo(1)" [disabled]="page() === 1 || loading()"></button>
            <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-angle-left" (click)="goTo(page() - 1)" [disabled]="page() === 1 || loading()"></button>
            <div class="app-mono text-xs text-slate-600 dark:text-slate-300 px-2">Page {{ page() }} / {{ totalPages() }}</div>
            <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-angle-right" (click)="goTo(page() + 1)" [disabled]="page() === totalPages() || loading()"></button>
            <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-angle-double-right" (click)="goTo(totalPages())" [disabled]="page() === totalPages() || loading()"></button>
          </div>
        </div>
      </div>

      <div class="mt-4 overflow-x-auto rounded-xl border border-slate-200/70 dark:border-slate-700/60">
        <table class="min-w-[900px] w-full text-sm">
          <thead>
            <tr class="bg-slate-50 dark:bg-slate-900/40">
              <th class="px-3 py-3 text-left font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap w-[200px]">Contact Person</th>
              <th class="px-3 py-3 text-left font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap w-[260px]">Client/Business Name</th>
              <th
                *ngFor="let s of services()"
                class="px-3 py-3 text-left font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap border-l border-slate-200/70 dark:border-slate-700/60"
              >
                <div class="app-mono text-xs">{{ s.code }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400 max-w-[170px] truncate">{{ s.name }}</div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr *ngIf="!loading() && clients().length === 0">
              <td colspan="99" class="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">No Data Found..!!</td>
            </tr>
            <tr *ngFor="let c of clients()" class="border-t border-slate-200/70 dark:border-slate-700/60">
              <td class="px-3 py-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">{{ c.contactPerson || '—' }}</td>
              <td class="px-3 py-3 text-slate-900 dark:text-slate-100 whitespace-nowrap">
                <div class="min-w-0">
                  <div class="font-semibold truncate max-w-[260px]">{{ c.legalName }}</div>
                  <div class="app-mono text-[11px] text-slate-500 dark:text-slate-400" *ngIf="c.customerCode">{{ c.customerCode }}</div>
                </div>
              </td>
              <td
                *ngFor="let s of services()"
                class="px-3 py-3 border-l border-slate-200/70 dark:border-slate-700/60"
              >
                <span
                  *ngIf="isActive(c.id, s.id)"
                  class="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"
                >
                  <span class="pi pi-check text-xs"></span>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-customer-learn-dialog [(visible)]="learnVisible"></app-customer-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatrixPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly loading = signal(false)
  readonly groups = signal<GroupPick[]>([])
  readonly departments = signal<DeptPick[]>([])

  groupId: string | null = null
  departmentId: string | null = null
  q = ''

  readonly services = signal<MatrixService[]>([])
  readonly clients = signal<MatrixClient[]>([])
  readonly entries = signal<MatrixEntry[]>([])
  readonly entryIndex = signal<Record<string, Record<string, boolean>>>({})
  readonly page = signal(1)
  readonly totalPages = signal(1)
  readonly pageSize = signal(25)

  learnVisible = false

  constructor() {
    this.http
      .get<{ items: GroupPick[] }>('/api/v1/clients/groups')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.groups.set(res.items ?? []))

    this.http
      .get<{ items: Array<{ id: string; name: string }> }>('/api/v1/setup/departments', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.departments.set((res.items ?? []).map((d) => ({ id: d.id, name: d.name }))))

    this.find()
  }

  groupOptions() {
    return [{ id: null as any, name: 'All Customer Group' }, ...this.groups()]
  }

  departmentOptions() {
    return [{ id: null as any, name: 'All Department' }, ...this.departments()]
  }

  find() {
    this.goTo(1)
  }

  goTo(p: number) {
    const next = Math.max(1, p)
    this.page.set(next)
    this.load()
  }

  load() {
    this.loading.set(true)
    this.http
      .get<GridResponse>('/api/v1/matrix/grid', {
        params: {
          groupId: this.groupId || '',
          departmentId: this.departmentId || '',
          q: this.q.trim() || '',
          page: String(this.page()),
          pageSize: String(this.pageSize()),
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.services.set(res.services ?? [])
          this.clients.set(res.clients ?? [])
          this.entries.set(res.entries ?? [])
          this.totalPages.set(res.totalPages ?? 1)

          const idx: Record<string, Record<string, boolean>> = {}
          for (const e of res.entries ?? []) {
            if (!e.isActive) continue
            idx[e.clientId] = idx[e.clientId] || {}
            idx[e.clientId][e.serviceId] = true
          }
          this.entryIndex.set(idx)
          this.loading.set(false)
        },
        error: () => this.loading.set(false),
      })
  }

  isActive(clientId: string, serviceId: string) {
    return !!this.entryIndex()[clientId]?.[serviceId]
  }

  download() {
    const services = this.services()
    const rows = this.clients()
    const header = ['Contact Person', 'Client/Business Name', ...services.map((s) => s.code)]
    const lines = [
      header.join(','),
      ...rows.map((r) => {
        const base = [r.contactPerson ?? '', r.legalName ?? '']
        const cells = services.map((s) => (this.isActive(r.id, s.id) ? 'Yes' : ''))
        return [...base, ...cells].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')
      }),
    ].join('\n')

    const blob = new Blob([lines], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'customer_matrix.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }
}
