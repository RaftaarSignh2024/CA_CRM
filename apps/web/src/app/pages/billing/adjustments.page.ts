import { CurrencyPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { ActivatedRoute, Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'

type AdjustmentRow = {
  id: string; type: string; amount: number; note?: string | null
  creditNo?: string; creditDate?: string; createdAt: string
  invoice: {
    id: string; invoiceNo: string; invoiceDate: string
    client: { id: string; legalName: string }
    company: { id: string; name: string }
  }
}

@Component({
  selector: 'app-adjustments-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, CurrencyPipe, DecimalPipe, FormsModule, ButtonModule, DropdownModule, InputTextModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.9rem; }
    .page-title { font-size:1.3rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:0.4rem; }
    .hdr-actions { display:flex; align-items:center; gap:0.6rem; }
    .btn-new   { padding:0 1rem; height:2.2rem; border-radius:0.5rem; background:#0ea5e9; border:0; color:white; font-size:0.8rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }
    .btn-learn { padding:0 1rem; height:2.2rem; border-radius:0.5rem; background:#ef4444; border:0; color:white; font-size:0.8rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }
    /* Filter bar */
    .filter-bar { display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap; margin-bottom:0.85rem; }
    .filter-bar ::ng-deep .p-dropdown { min-width:170px; height:2.1rem; }
    .filter-bar ::ng-deep .p-dropdown .p-dropdown-label { font-size:0.8rem; padding:0.3rem 0.6rem; }
    .period-lbl { font-size:0.8rem; font-weight:600; color:#374151; }
    .date-inp { border:1px solid #d1d5db; border-radius:0.4rem; padding:0.3rem 0.55rem; font-size:0.8rem; color:#374151; width:120px; }
    .btn-search { padding:0 0.9rem; height:2.1rem; border-radius:0.4rem; background:#0ea5e9; border:0; color:white; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.35rem; }
    .btn-export { padding:0 0.9rem; height:2.1rem; border-radius:0.4rem; background:#0d9488; border:0; color:white; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.35rem; }
    /* Table */
    .tbl-bar { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.5rem; font-size:0.8rem; color:#374151; }
    .search-inp { border:1px solid #e2e8f0; border-radius:0.45rem; padding:0.3rem 0.6rem; font-size:0.8rem; width:180px; }
    .adj-table { width:100%; border-collapse:collapse; font-size:0.78rem; }
    .adj-table th { background:#f8fafc; border:1px solid #e2e8f0; padding:0.5rem 0.55rem; text-align:left; font-weight:700; color:#374151; white-space:nowrap; }
    .adj-table td { border:1px solid #e2e8f0; padding:0.42rem 0.55rem; color:#475569; vertical-align:middle; }
    .adj-table tr:hover td { background:#f8fafc; }
    .adj-table .r { text-align:right; }
    .sort-arr { opacity:0.35; font-size:0.65rem; margin-left:0.2rem; }
    .empty-msg { text-align:center; padding:2.5rem; color:#94a3b8; font-size:0.85rem; }
    /* Action */
    .action-wrap { position:relative; display:inline-block; }
    .btn-action { padding:0 0.65rem; height:1.9rem; border-radius:0.4rem; background:white; border:1px solid #cbd5e1; color:#374151; font-size:0.78rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.3rem; }
    .action-menu { position:absolute; right:0; top:100%; margin-top:2px; background:white; border:1px solid #e2e8f0; border-radius:0.5rem; box-shadow:0 4px 16px rgba(15,23,42,0.1); z-index:100; min-width:140px; overflow:hidden; }
    .action-item { display:block; width:100%; text-align:left; padding:0.5rem 0.8rem; font-size:0.8rem; color:#374151; background:none; border:none; cursor:pointer; }
    .action-item:hover { background:#f0f9ff; color:#0284c7; }
    .action-item.del:hover { background:#fef2f2; color:#dc2626; }
    /* Pagination */
    .pag-bar { display:flex; align-items:center; justify-content:space-between; margin-top:0.6rem; font-size:0.78rem; color:#64748b; }
    .pag-btns { display:flex; gap:0.4rem; }
    .pag-btn { padding:0.3rem 0.75rem; border:1px solid #e2e8f0; border-radius:0.4rem; background:white; font-size:0.78rem; cursor:pointer; color:#374151; }
    .pag-btn:disabled { opacity:0.4; cursor:not-allowed; }
  `],
  template: `
    <!-- Header -->
    <div class="page-hdr">
      <div>
        <div style="font-size:0.73rem;color:#64748b;margin-bottom:0.2rem">{{ title() }}</div>
        <div class="page-title"><span style="color:#0ea5e9">₹</span> {{ title() }}</div>
      </div>
      <div class="hdr-actions">
        <label style="display:flex;align-items:center;gap:0.4rem;font-size:0.78rem;color:#475569;cursor:pointer">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <button class="btn-new" type="button" (click)="openNew()">
          <span class="pi pi-plus"></span> New {{ noteLabel() }}
        </button>
        <button class="btn-learn" type="button">
          <span class="pi pi-graduation-cap"></span> Learn
        </button>
      </div>
    </div>

    <!-- Filter bar -->
    <div class="filter-bar">
      <p-dropdown [options]="companyOpts" [(ngModel)]="selCompany" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
      <span class="period-lbl">Period:</span>
      <input class="date-inp" type="date" [(ngModel)]="periodFrom" />
      <input class="date-inp" type="date" [(ngModel)]="periodTo" />
      <button class="btn-search" type="button" (click)="load()">
        <span class="pi pi-search"></span> Search
      </button>
      <button class="btn-export" type="button" (click)="export()">
        <span class="pi pi-download"></span> Export
      </button>
    </div>

    <!-- Table bar -->
    <div class="tbl-bar">
      <div style="display:flex;align-items:center;gap:0.5rem">
        Show
        <select [(ngModel)]="pageSize" (change)="page=1" style="border:1px solid #e2e8f0;border-radius:0.4rem;padding:0.2rem 0.4rem;font-size:0.8rem">
          <option *ngFor="let n of [10,25,50,100]" [value]="n">{{ n }}</option>
        </select>
        entries
      </div>
      <div style="display:flex;align-items:center;gap:0.5rem">
        Search: <input class="search-inp" [(ngModel)]="searchQ" (input)="page=1" />
      </div>
    </div>

    <!-- Table -->
    <div style="overflow-x:auto">
      <table class="adj-table">
        <thead>
          <tr>
            <th># <span class="pi pi-sort sort-arr"></span></th>
            <th>Customer <span class="pi pi-sort sort-arr"></span></th>
            <th>{{ dateCol() }} <span class="pi pi-sort sort-arr"></span></th>
            <th>{{ noCol() }} <span class="pi pi-sort sort-arr"></span></th>
            <th>Description <span class="pi pi-sort sort-arr"></span></th>
            <th class="r">{{ amtCol() }} <span class="pi pi-sort sort-arr"></span></th>
            <th>Action <span class="pi pi-sort sort-arr"></span></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of visibleRows(); let i = index">
            <td>{{ (page-1)*pageSize + i + 1 }}</td>
            <td>{{ row.invoice?.client?.legalName }}</td>
            <td>{{ (row.creditDate || row.createdAt) | date:'dd-MMM-yyyy' }}</td>
            <td>{{ row.creditNo || ('CN-' + row.id.slice(0,6).toUpperCase()) }}</td>
            <td>{{ row.note || row.invoice?.invoiceNo || '—' }}</td>
            <td class="r">{{ row.amount | number:'1.0-0' }}</td>
            <td>
              <div class="action-wrap">
                <button class="btn-action" type="button" (click)="toggleMenu(row.id)">
                  Action <span class="pi pi-chevron-down" style="font-size:0.65rem"></span>
                </button>
                <div class="action-menu" *ngIf="openMenuId===row.id">
                  <button class="action-item" type="button" (click)="menuAct('view',row)">
                    <span class="pi pi-eye" style="margin-right:0.4rem"></span>View
                  </button>
                  <button class="action-item" type="button" (click)="menuAct('email',row)">
                    <span class="pi pi-envelope" style="margin-right:0.4rem"></span>Send Email
                  </button>
                  <button class="action-item del" type="button" (click)="menuAct('delete',row)">
                    <span class="pi pi-trash" style="margin-right:0.4rem"></span>Delete
                  </button>
                </div>
              </div>
            </td>
          </tr>
          <tr *ngIf="visibleRows().length===0">
            <td colspan="7" class="empty-msg">
              <span class="pi pi-inbox" style="font-size:1.5rem;display:block;margin-bottom:0.5rem"></span>
              No Records Found !!
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div class="pag-bar">
      <div>Showing {{ showFrom() }} to {{ showTo() }} of {{ filteredRows().length }} entries</div>
      <div class="pag-btns">
        <button class="pag-btn" [disabled]="page===1" (click)="page=page-1">← Previous</button>
        <button class="pag-btn" [disabled]="showTo()>=filteredRows().length" (click)="page=page+1">Next →</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdjustmentsPageComponent {
  private readonly http = inject(HttpClient)
  private readonly route = inject(ActivatedRoute)
  private readonly router = inject(Router)

  readonly title     = computed(() => String(this.route.snapshot.data['title'] ?? 'Credit Notes'))
  readonly type      = computed(() => String(this.route.snapshot.data['type']  ?? 'CREDIT'))
  readonly noteLabel = computed(() => this.type() === 'DEBIT' ? 'Debit Note' : 'Credit Note')
  readonly dateCol   = computed(() => this.type() === 'DEBIT' ? 'Debit Date'   : 'Credit Date')
  readonly noCol     = computed(() => this.type() === 'DEBIT' ? 'Debit No.'    : 'Credit No.')
  readonly amtCol    = computed(() => this.type() === 'DEBIT' ? 'Debit Amount' : 'Credit Amount')

  makeDefault = false
  openMenuId: string | null = null
  searchQ = ''
  page = 1
  pageSize = 50
  selCompany = 'all'
  periodFrom = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  periodTo   = new Date().toISOString().slice(0, 10)

  companyOpts = [{ label: 'Select Company', value: 'all' }]

  readonly items   = signal<AdjustmentRow[]>([])
  readonly loading = signal(false)
  readonly submitting = signal(false)
  readonly error      = signal<string | null>(null)

  readonly filteredRows = computed(() => {
    const q = this.searchQ.toLowerCase()
    if (!q) return this.items()
    return this.items().filter(r =>
      r.invoice?.client?.legalName?.toLowerCase().includes(q) ||
      r.note?.toLowerCase().includes(q) ||
      r.creditNo?.toLowerCase().includes(q)
    )
  })

  readonly visibleRows = computed(() => {
    const s = (this.page - 1) * this.pageSize
    return this.filteredRows().slice(s, s + this.pageSize)
  })

  showFrom() { return this.filteredRows().length === 0 ? 0 : (this.page - 1) * this.pageSize + 1 }
  showTo()   { return Math.min(this.page * this.pageSize, this.filteredRows().length) }

  constructor() {
    this.http.get<any[]>('/api/v1/billing/companies').pipe(takeUntilDestroyed())
      .subscribe(r => this.companyOpts.push(...(r || []).map((c: any) => ({ label: c.name, value: c.id }))))
    this.load()
  }

  load() {
    this.loading.set(true)
    this.openMenuId = null
    const params: any = { type: this.type(), page: '1', pageSize: '200' }
    if (this.selCompany !== 'all') params.companyId = this.selCompany
    if (this.periodFrom) params.from = this.periodFrom
    if (this.periodTo)   params.to   = this.periodTo
    this.http.get<{ items: AdjustmentRow[] }>('/api/v1/billing/adjustments', { params }).pipe(takeUntilDestroyed())
      .subscribe({ next: r => { this.items.set(r.items ?? []); this.loading.set(false) }, error: () => this.loading.set(false) })
  }

  reload() { this.load() }

  toggleMenu(id: string) { this.openMenuId = this.openMenuId === id ? null : id }

  menuAct(action: string, row: AdjustmentRow) {
    this.openMenuId = null
    if (action === 'delete' && confirm('Delete this note?')) {
      this.http.delete(`/api/v1/billing/adjustments/${row.id}`).pipe(takeUntilDestroyed())
        .subscribe({ next: () => this.load() })
    }
  }

  openNew() {
    const path = this.type() === 'DEBIT' ? '/app/billing/debit-notes/new' : '/app/billing/credit-notes/new'
    this.router.navigateByUrl(path)
  }

  export() {
    const hdrs = ['#','Customer', this.dateCol(), this.noCol(), 'Description', this.amtCol()]
    const rows = this.filteredRows().map((r, i) => [
      i + 1, r.invoice?.client?.legalName,
      r.creditDate || r.createdAt, r.creditNo || '',
      r.note || '', r.amount
    ])
    const csv = [hdrs, ...rows].map(r => r.join(',')).join('\n')
    const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = (this.type() === 'DEBIT' ? 'debit' : 'credit') + '-notes.csv'; a.click()
  }

  // For backward compat with existing route data binding
  readonly clients = signal<any[]>([])
  readonly invoices = signal<any[]>([])
  clientId: string | null = null
  invoiceId: string | null = null
  amount = ''; note = ''
  loadInvoicesForClient() {}
  create() {}
}
