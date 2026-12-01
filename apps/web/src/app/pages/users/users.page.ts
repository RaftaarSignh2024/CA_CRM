import { NgClass, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DialogModule } from 'primeng/dialog'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableLazyLoadEvent, TableModule } from 'primeng/table'
import { TagModule } from 'primeng/tag'
import { UserLearnDialogComponent } from './user-learn-dialog.component'
import { catchError, of } from 'rxjs'

type UserRow = {
  id: string
  email: string
  name: string
  status: string
  phone?: string | null
  designation?: string | null
  activeTasks?: number
  reportingTo?: { id: string; name: string } | null
  workingUnder?: { id: string; name: string } | null
  lastLoginAt?: string | null
  updatedAt: string
}

type UsersSummary = {
  activeUsers: number
  usersWithNoTasks: number
  usersOnLeave: number
  profileDisabled: number
}

type StatCardType = 'ACTIVE' | 'NO_TASKS' | 'ON_LEAVE' | 'DISABLED'

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, DialogModule, DropdownModule, InputTextModule, TableModule, TagModule, UserLearnDialogComponent],
  template: `
    <div class="app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <div class="text-xs text-slate-500 dark:text-slate-400">Users</div>
          <div class="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">Users</div>
        </div>

        <div class="flex items-center gap-2">
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-sitemap" label="Organization Structure" (click)="router.navigateByUrl('/app/setup/organization-structure')"></button>
          <button pButton type="button" class="p-button-sm p-button-secondary" icon="pi pi-upload" label="Import Users" (click)="router.navigateByUrl('/app/users/import')"></button>
          <button pButton type="button" class="p-button-sm p-button-danger" icon="pi pi-graduation-cap" label="Learn" (click)="learnVisible = true"></button>
          <button pButton type="button" class="p-button-sm" icon="pi pi-plus" label="New User" (click)="router.navigateByUrl('/app/users/new')"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-12 gap-4" *ngIf="summary() as s">
      <!-- Active Users -->
      <div class="col-span-3 app-card px-4 py-3 border-l-4 border-l-emerald-500 cursor-pointer hover:shadow-md transition select-none" (click)="openStatPopup('ACTIVE', 'Active Users', s.activeUsers)">
        <div class="flex items-center justify-between">
          <div class="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Active Users</div>
          <div class="app-mono text-sm text-emerald-700 dark:text-emerald-300">{{ s.activeUsers }}</div>
        </div>
      </div>
      <!-- No Tasks -->
      <div class="col-span-3 app-card px-4 py-3 border-l-4 border-l-sky-500 cursor-pointer hover:shadow-md transition select-none" (click)="openStatPopup('NO_TASKS', 'Users with no tasks', s.usersWithNoTasks)">
        <div class="flex items-center justify-between">
          <div class="text-sm font-semibold text-sky-700 dark:text-sky-300">Users with no tasks</div>
          <div class="app-mono text-sm text-sky-700 dark:text-sky-300">{{ s.usersWithNoTasks }}</div>
        </div>
      </div>
      <!-- On Leave -->
      <div class="col-span-3 app-card px-4 py-3 border-l-4 border-l-amber-500 cursor-pointer hover:shadow-md transition select-none" (click)="openStatPopup('ON_LEAVE', 'Users on-leave', s.usersOnLeave)">
        <div class="flex items-center justify-between">
          <div class="text-sm font-semibold text-amber-700 dark:text-amber-300">Users on-leave</div>
          <div class="app-mono text-sm text-amber-700 dark:text-amber-300">{{ s.usersOnLeave }}</div>
        </div>
      </div>
      <!-- Disabled -->
      <div class="col-span-3 app-card px-4 py-3 border-l-4 border-l-rose-500 cursor-pointer hover:shadow-md transition select-none" (click)="openStatPopup('DISABLED', 'Profile disabled', s.profileDisabled)">
        <div class="flex items-center justify-between">
          <div class="text-sm font-semibold text-rose-700 dark:text-rose-300">Profile disabled</div>
          <div class="app-mono text-sm text-rose-700 dark:text-rose-300">{{ s.profileDisabled }}</div>
        </div>
      </div>
    </div>

    <!-- ── Stat Popup Dialog ── -->
    <p-dialog
      [(visible)]="statPopupVisible"
      [modal]="true"
      [closable]="true"
      [style]="{ width: '800px', 'max-width': '96vw' }"
      [contentStyle]="{ padding: '0' }"
      appendTo="body"
    >
      <ng-template pTemplate="header">
        <div class="flex items-center justify-between w-full gap-4 pr-2">
          <span class="text-base font-bold text-slate-800">{{ statPopupTitle }}({{ statPopupCount }})</span>
          <div class="relative">
            <span class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></span>
            <input pInputText class="pl-9 h-8 text-xs w-56 border-slate-200 rounded" [(ngModel)]="popupSearch" placeholder="Search By Name" />
          </div>
        </div>
      </ng-template>

      <div style="max-height: 400px; overflow-y: auto;">
        <div *ngIf="popupLoading()" class="py-12 text-center text-sm text-slate-500">Loading...</div>
        <table *ngIf="!popupLoading()" class="w-full text-xs border-collapse">
          <thead class="sticky top-0 z-10">
            <tr class="bg-slate-50 border-b border-slate-200">
              <th class="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-600 w-10">#</th>
              <th class="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-600">Name</th>
              <th class="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-600">Email</th>
              <th class="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-600">Contact</th>
              <th class="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-600">Designation</th>
              <th class="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-600">Under Partner</th>
              <th class="px-4 py-3 text-left text-[11px] font-black uppercase text-slate-600">Reporting To</th>
            </tr>
          </thead>
          <tbody>
            <tr
              *ngFor="let u of filteredPopupUsers(); let i = index"
              class="border-b border-slate-100 hover:bg-blue-50 cursor-pointer transition"
              (click)="router.navigateByUrl('/app/users/' + u.id); statPopupVisible = false"
            >
              <td class="px-4 py-2 text-slate-400 text-center">{{ i + 1 }}</td>
              <td class="px-4 py-2 font-semibold text-slate-800">{{ u.name }}</td>
              <td class="px-4 py-2 text-slate-600 font-mono text-[11px]">{{ u.email }}</td>
              <td class="px-4 py-2 text-slate-600 font-mono">{{ u.phone || '—' }}</td>
              <td class="px-4 py-2 text-slate-600">{{ u.designation || '—' }}</td>
              <td class="px-4 py-2 text-slate-600">{{ u.workingUnder?.name || '—' }}</td>
              <td class="px-4 py-2 text-slate-600">{{ u.reportingTo?.name || '—' }}</td>
            </tr>
            <tr *ngIf="filteredPopupUsers().length === 0">
              <td colspan="7" class="px-4 py-12 text-center text-slate-400 italic text-sm">No users found.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <ng-template pTemplate="footer">
        <div class="flex justify-end px-4 py-3 border-t border-slate-100">
          <button pButton type="button" label="Close" class="p-button-sm p-button-outlined" (click)="statPopupVisible = false"></button>
        </div>
      </ng-template>
    </p-dialog>

    <div class="mt-4 app-card px-4 py-3">
      <div class="flex items-center justify-between gap-4">
        <div class="text-sm text-slate-700 dark:text-slate-200">Users ({{ total() }})</div>
        <div class="flex items-center gap-2">
          <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-list" [ngClass]="view() === 'list' ? 'text-ink-700 dark:text-ink-200' : ''" (click)="setView('list')"></button>
          <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-th-large" [ngClass]="view() === 'grid' ? 'text-ink-700 dark:text-ink-200' : ''" (click)="setView('grid')"></button>
          <span class="pi pi-search text-slate-500 dark:text-slate-400"></span>
          <input pInputText type="text" [(ngModel)]="q" placeholder="Search" class="w-[260px]" (keydown.enter)="reload()" />
          <button pButton type="button" icon="pi pi-refresh" class="p-button-text" (click)="reload()"></button>
        </div>
      </div>
    </div>

    <div class="mt-4 app-card px-3 py-2" *ngIf="view() === 'list'">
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
            <th style="width: 18%">Employee Name</th>
            <th style="width: 12%">Designation</th>
            <th style="width: 20%">Email</th>
            <th style="width: 12%">Phone</th>
            <th style="width: 10%">Active Tasks</th>
            <th style="width: 14%">Reporting To</th>
            <th style="width: 14%">Working Under</th>
            <th style="width: 10%">Status</th>
          </tr>
        </ng-template>
        <ng-template pTemplate="body" let-row>
          <tr class="cursor-pointer" (click)="router.navigateByUrl('/app/users/' + row.id)">
            <td class="text-sm text-slate-900 dark:text-slate-100 truncate">{{ row.name }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.designation || '—' }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200 truncate">{{ row.email }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200">{{ row.phone || '—' }}</td>
            <td class="app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.activeTasks ?? 0 }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.reportingTo?.name || '—' }}</td>
            <td class="text-sm text-slate-700 dark:text-slate-200 truncate">{{ row.workingUnder?.name || '—' }}</td>
            <td><p-tag [value]="row.status" [severity]="row.status === 'ACTIVE' ? 'success' : 'danger'"></p-tag></td>
          </tr>
        </ng-template>
      </p-table>
    </div>

    <div class="mt-4 app-card px-4 py-4" *ngIf="view() === 'grid'">
      <div class="flex items-center justify-between gap-3">
        <div class="text-sm text-slate-600 dark:text-slate-300">Showing {{ items().length }} of {{ total() }}</div>
        <div class="flex items-center gap-2">
          <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-angle-left" (click)="prevPage()" [disabled]="page() <= 1 || loading()"></button>
          <div class="app-mono text-xs text-slate-600 dark:text-slate-300">Page {{ page() }}</div>
          <button pButton type="button" class="p-button-text p-button-sm" icon="pi pi-angle-right" (click)="nextPage()" [disabled]="page() >= totalPages() || loading()"></button>
          <p-dropdown class="app-topbar-dd" styleClass="w-[92px]" [options]="pageSizeOptions" [(ngModel)]="pageSizeValue" optionLabel="label" optionValue="value" appendTo="body" (ngModelChange)="onChangePageSize($event)"></p-dropdown>
        </div>
      </div>

      <div *ngIf="loading()" class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Loading...</div>
      <div *ngIf="!loading() && items().length === 0" class="py-10 text-center text-sm text-slate-500 dark:text-slate-400">No users found.</div>

      <div class="mt-4 grid grid-cols-12 gap-4" *ngIf="!loading() && items().length">
        <button
          type="button"
          class="col-span-12 md:col-span-6 xl:col-span-4 text-left app-card px-4 py-4 hover:bg-white/90 dark:hover:bg-slate-900/70 transition"
          *ngFor="let row of items()"
          (click)="router.navigateByUrl('/app/users/' + row.id)"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="h-10 w-10 rounded-full bg-ink-600 text-white grid place-items-center text-sm font-semibold shrink-0">{{ initials(row.name) }}</div>
              <div class="min-w-0">
                <div class="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{{ row.name }}</div>
                <div class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ row.designation || '—' }}</div>
              </div>
            </div>
            <p-tag [value]="row.status" [severity]="row.status === 'ACTIVE' ? 'success' : 'danger'"></p-tag>
          </div>
          <div class="mt-3 grid grid-cols-12 gap-y-2 text-sm">
            <div class="col-span-4 text-xs text-slate-500 dark:text-slate-400">Email</div>
            <div class="col-span-8 app-mono text-xs text-slate-700 dark:text-slate-200 truncate">{{ row.email }}</div>
            <div class="col-span-4 text-xs text-slate-500 dark:text-slate-400">Phone</div>
            <div class="col-span-8 app-mono text-xs text-slate-700 dark:text-slate-200 truncate">{{ row.phone || '—' }}</div>
            <div class="col-span-6 text-xs text-slate-500 dark:text-slate-400">Active Tasks</div>
            <div class="col-span-6 app-mono text-xs text-slate-700 dark:text-slate-200 text-right">{{ row.activeTasks ?? 0 }}</div>
            <div class="col-span-4 text-xs text-slate-500 dark:text-slate-400">Reporting</div>
            <div class="col-span-8 text-xs text-slate-700 dark:text-slate-200 truncate">{{ row.reportingTo?.name || '—' }}</div>
            <div class="col-span-4 text-xs text-slate-500 dark:text-slate-400">Working</div>
            <div class="col-span-8 text-xs text-slate-700 dark:text-slate-200 truncate">{{ row.workingUnder?.name || '—' }}</div>
          </div>
        </button>
      </div>
    </div>

    <app-user-learn-dialog [(visible)]="learnVisible"></app-user-learn-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPageComponent {
  private readonly http = inject(HttpClient)
  private readonly cdr = inject(ChangeDetectorRef)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  q = ''
  readonly page = signal(1)
  readonly pageSize = signal(25)
  readonly total = signal(0)
  readonly items = signal<UserRow[]>([])
  readonly loading = signal(false)
  readonly summary = signal<UsersSummary | null>(null)
  readonly view = signal<'list' | 'grid'>('list')
  learnVisible = false

  // ── Stat popup ──
  statPopupVisible = false
  statPopupTitle = ''
  statPopupCount = 0
  popupSearch = ''
  readonly popupLoading = signal(false)
  readonly popupUsers = signal<UserRow[]>([])

  filteredPopupUsers(): UserRow[] {
    const q = this.popupSearch.toLowerCase().trim()
    if (!q) return this.popupUsers()
    return this.popupUsers().filter(u => u.name?.toLowerCase().includes(q))
  }

  openStatPopup(type: StatCardType, title: string, count: number) {
    this.statPopupTitle = title
    this.statPopupCount = count
    this.popupSearch = ''
    this.statPopupVisible = true
    this.popupLoading.set(true)
    this.cdr.markForCheck()

    const statusMap: Record<StatCardType, string> = {
      ACTIVE: 'ACTIVE',
      NO_TASKS: 'NO_TASKS',
      ON_LEAVE: 'ON_LEAVE',
      DISABLED: 'DISABLED',
    }

    this.http
      .get<{ total: number; items: UserRow[] }>('/api/v1/users', {
        params: { status: statusMap[type], page: '1', pageSize: '200' },
      })
      .pipe(catchError(() => of({ total: 0, items: [] })))
      .subscribe((res) => {
        this.popupUsers.set(res.items ?? [])
        this.statPopupCount = res.total ?? count
        this.popupLoading.set(false)
        this.cdr.markForCheck()
      })
  }

  readonly pageSizeOptions = [
    { label: '25', value: 25 },
    { label: '50', value: 50 },
    { label: '100', value: 100 },
  ]
  pageSizeValue = 25

  constructor() {
    this.reload()
    this.http
      .get<UsersSummary>('/api/v1/users/summary')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.summary.set(res))
  }

  onLazyLoad(event: TableLazyLoadEvent) {
    const first = event.first ?? 0
    const rows = event.rows ?? this.pageSize()
    this.pageSize.set(rows)
    this.pageSizeValue = rows
    this.page.set(Math.floor(first / rows) + 1)
    this.reload()
  }

  totalPages() {
    const ps = this.pageSize()
    return Math.max(1, Math.ceil(this.total() / Math.max(1, ps)))
  }

  setView(v: 'list' | 'grid') { this.view.set(v) }

  prevPage() {
    if (this.page() <= 1) return
    this.page.set(this.page() - 1)
    this.reload()
  }

  nextPage() {
    if (this.page() >= this.totalPages()) return
    this.page.set(this.page() + 1)
    this.reload()
  }

  onChangePageSize(v: number) {
    const next = Number(v) || 25
    this.pageSize.set(next)
    this.pageSizeValue = next
    this.page.set(1)
    this.reload()
  }

  reload() {
    this.loading.set(true)
    this.http
      .get<{ total: number; items: UserRow[] }>('/api/v1/users', {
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

  initials(name: string) {
    const parts = String(name ?? '').split(' ').map(p => p.trim()).filter(Boolean)
    const a = parts[0]?.[0] ?? ''
    const b = parts[1]?.[0] ?? ''
    return `${a}${b}`.toUpperCase() || '—'
  }
}
