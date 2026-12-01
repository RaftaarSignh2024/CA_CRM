import { CurrencyPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'

type CompanyRow = { id: string; name: string }
type ClientRow  = { id: string; legalName: string }

type ReceiptRow = {
  id: string
  receiptNo: string
  receiptDate: string
  company: { id: string; name: string }
  client: { id: string; legalName: string }
  description: string
  amount: number
  bankName: string
  unsettledAmount: number
  otherCharges: number
  allocations?: any[]
}

@Component({
  selector: 'app-receipts-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, CurrencyPipe, DecimalPipe, FormsModule, ButtonModule, DropdownModule, InputTextModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem; }
    .page-title { font-size:1.3rem; font-weight:800; color:#0f172a; }
    .hdr-actions { display:flex; align-items:center; gap:0.6rem; }
    .btn-new { padding:0 1rem; height:2.2rem; border-radius:0.5rem; background:#0ea5e9; border:0; color:white; font-size:0.8rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }
    .btn-learn { padding:0 1rem; height:2.2rem; border-radius:0.5rem; background:#ef4444; border:0; color:white; font-size:0.8rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }
    /* Filter panel */
    .filter-panel { background:white; border:1px solid #e2e8f0; border-radius:0.65rem; overflow:hidden; margin-bottom:1rem; }
    .filter-grid { display:grid; grid-template-columns:1fr 1fr 1fr auto; }
    .filter-col { border-right:1px solid #e2e8f0; }
    .filter-col:last-child { border-right:0; }
    .filter-col-hdr { background:#f8fafc; padding:0.5rem 0.85rem; font-size:0.75rem; font-weight:700; color:#374151; border-bottom:1px solid #e2e8f0; }
    .filter-col-body { padding:0.6rem 0.85rem; display:flex; align-items:center; gap:0.5rem; }
    .filter-col-body ::ng-deep .p-dropdown { width:100%; }
    .date-inp { border:1px solid #e2e8f0; border-radius:0.4rem; padding:0.3rem 0.55rem; font-size:0.8rem; color:#374151; width:110px; }
    .filter-actions { display:flex; flex-direction:column; gap:0.35rem; padding:0.5rem 0.75rem; justify-content:center; }
    .btn-search { padding:0 0.9rem; height:2rem; border-radius:0.4rem; background:#0ea5e9; border:0; color:white; font-size:0.78rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.35rem; white-space:nowrap; }
    .btn-reset  { padding:0 0.9rem; height:2rem; border-radius:0.4rem; background:white; border:1px solid #e2e8f0; color:#374151; font-size:0.78rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.35rem; }
    .btn-export { padding:0 0.9rem; height:2rem; border-radius:0.4rem; background:white; border:1px solid #e2e8f0; color:#374151; font-size:0.78rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.35rem; }
    /* Table area */
    .tbl-bar { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.5rem; font-size:0.8rem; color:#374151; }
    .search-inp { border:1px solid #e2e8f0; border-radius:0.45rem; padding:0.3rem 0.6rem; font-size:0.8rem; width:180px; }
    .rec-table { width:100%; border-collapse:collapse; font-size:0.78rem; }
    .rec-table th { background:#f8fafc; border:1px solid #e2e8f0; padding:0.5rem 0.55rem; text-align:left; font-weight:700; color:#374151; white-space:nowrap; }
    .rec-table td { border:1px solid #e2e8f0; padding:0.42rem 0.55rem; color:#475569; vertical-align:middle; }
    .rec-table tr:hover td { background:#f8fafc; }
    .rec-table .r { text-align:right; }
    .empty-msg { text-align:center; padding:2.5rem; color:#94a3b8; font-size:0.85rem; }
    /* Action dropdown */
    .action-wrap { position:relative; display:inline-block; }
    .btn-action { padding:0 0.75rem; height:2rem; border-radius:0.4rem; background:white; border:1px solid #cbd5e1; color:#374151; font-size:0.78rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.35rem; }
    .action-menu { position:absolute; right:0; top:100%; margin-top:2px; background:white; border:1px solid #e2e8f0; border-radius:0.5rem; box-shadow:0 4px 16px rgba(15,23,42,0.1); z-index:100; min-width:160px; overflow:hidden; }
    .action-item { display:block; width:100%; text-align:left; padding:0.55rem 0.85rem; font-size:0.8rem; color:#374151; background:none; border:none; cursor:pointer; }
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
        <div style="font-size:0.73rem;color:#64748b;margin-bottom:0.2rem">
          <span style="color:#0ea5e9;cursor:pointer">Receipt(s)</span> » List
        </div>
        <div class="page-title">Receipt(s)</div>
      </div>
      <div class="hdr-actions">
        <label style="display:flex;align-items:center;gap:0.4rem;font-size:0.78rem;color:#475569;cursor:pointer">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <button class="btn-new" type="button" (click)="openNewReceipt()">
          <span class="pi pi-plus"></span> New Receipt
        </button>
        <button class="btn-learn" type="button">
          <span class="pi pi-graduation-cap"></span> Learn
        </button>
      </div>
    </div>

    <!-- Filter panel -->
    <div class="filter-panel">
      <div class="filter-grid">
        <div class="filter-col">
          <div class="filter-col-hdr">Company</div>
          <div class="filter-col-body">
            <p-dropdown [options]="companyOpts" [(ngModel)]="selCompany" optionLabel="label" optionValue="value" placeholder="Select Company" [showClear]="true" appendTo="body"></p-dropdown>
          </div>
        </div>
        <div class="filter-col">
          <div class="filter-col-hdr">Customer</div>
          <div class="filter-col-body">
            <p-dropdown [options]="clientOpts()" [(ngModel)]="selClient" optionLabel="label" optionValue="value" placeholder="Select Customer" [filter]="true" [showClear]="true" appendTo="body"></p-dropdown>
          </div>
        </div>
        <div class="filter-col">
          <div class="filter-col-hdr">Receipt Date</div>
          <div class="filter-col-body">
            <input class="date-inp" type="date" [(ngModel)]="dateFrom" placeholder="From Date" />
            <input class="date-inp" type="date" [(ngModel)]="dateTo" placeholder="To Date" />
          </div>
        </div>
        <div>
          <div class="filter-col-hdr" style="background:#f8fafc">&nbsp;</div>
          <div class="filter-actions">
            <button class="btn-search" type="button" (click)="load()">
              <span class="pi pi-search"></span> Search
            </button>
            <button class="btn-reset" type="button" (click)="resetFilters()">
              <span class="pi pi-refresh"></span> Reset
            </button>
            <button class="btn-export" type="button" (click)="export()">
              <span class="pi pi-download"></span> Export
            </button>
          </div>
        </div>
      </div>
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
        Search: <input class="search-inp" [(ngModel)]="searchQ" (input)="page=1" placeholder="" />
      </div>
    </div>

    <!-- Table -->
    <div style="overflow-x:auto">
      <table class="rec-table">
        <thead>
          <tr>
            <th>Receipt No. <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th>Company <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th>Client <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th>Receipt Date <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th>Description <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th class="r">Receipt Amount <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th>Bank Name <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th class="r">Unsettled Amount <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th class="r">Other Charges <span style="opacity:.35;font-size:.65rem" class="pi pi-sort"></span></th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of visibleRows(); let i = index">
            <td>{{ row.receiptNo || ('RCP-' + row.id.slice(0,6).toUpperCase()) }}</td>
            <td>{{ row.company?.name }}</td>
            <td>{{ row.client?.legalName }}</td>
            <td>{{ row.receiptDate | date:'dd-MMM-yyyy' }}</td>
            <td>{{ row.description }}</td>
            <td class="r">{{ row.amount | number:'1.0-0' }}</td>
            <td>{{ row.bankName || '—' }}</td>
            <td class="r">{{ row.unsettledAmount | number:'1.0-0' }}</td>
            <td class="r">{{ row.otherCharges | number:'1.0-0' }}</td>
            <td>
              <div class="action-wrap">
                <button class="btn-action" type="button" (click)="toggleMenu(row.id)">
                  Action <span class="pi pi-chevron-down" style="font-size:0.65rem"></span>
                </button>
                <div class="action-menu" *ngIf="openMenuId === row.id">
                  <button class="action-item" type="button" (click)="menuAction('preview', row)">
                    <span class="pi pi-file-pdf" style="margin-right:0.4rem"></span>Preview Receipt
                  </button>
                  <button class="action-item" type="button" (click)="menuAction('email', row)">
                    <span class="pi pi-envelope" style="margin-right:0.4rem"></span>Send Email
                  </button>
                  <button class="action-item" type="button" (click)="menuAction('whatsapp', row)">
                    <span class="pi pi-whatsapp" style="margin-right:0.4rem"></span>Send Whatsapp
                  </button>
                  <button class="action-item" type="button" (click)="menuAction('view', row)">
                    <span class="pi pi-eye" style="margin-right:0.4rem"></span>View
                  </button>
                  <button class="action-item del" type="button" (click)="menuAction('delete', row)">
                    <span class="pi pi-trash" style="margin-right:0.4rem"></span>Delete
                  </button>
                </div>
              </div>
            </td>
          </tr>
          <tr *ngIf="visibleRows().length === 0">
            <td colspan="10" class="empty-msg">
              <span class="pi pi-inbox" style="font-size:1.5rem;display:block;margin-bottom:0.5rem"></span>
              No Records Found !!
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div class="pag-bar">
      <div>Showing {{ showingFrom() }} to {{ showingTo() }} of {{ filteredRows().length }} entries</div>
      <div class="pag-btns">
        <button class="pag-btn" [disabled]="page===1" (click)="page=page-1">← Previous</button>
        <button class="pag-btn" [disabled]="showingTo()>=filteredRows().length" (click)="page=page+1">Next →</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceiptsPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)

  makeDefault = false
  openMenuId: string | null = null
  searchQ = ''
  page = 1
  pageSize = 50
  selCompany = ''
  selClient  = ''
  dateFrom = ''
  dateTo   = ''

  readonly companies = signal<CompanyRow[]>([])
  readonly clients   = signal<ClientRow[]>([])
  readonly receipts  = signal<ReceiptRow[]>([])
  readonly loading   = signal(false)

  readonly companyOpts = [{ label: 'Select Company', value: '' }]
  readonly clientOpts  = computed(() => [
    { label: 'Select Customer', value: '' },
    ...this.clients().map(c => ({ label: c.legalName, value: c.id }))
  ])

  readonly filteredRows = computed(() => {
    const q = this.searchQ.toLowerCase()
    if (!q) return this.receipts()
    return this.receipts().filter(r =>
      r.client?.legalName?.toLowerCase().includes(q) ||
      r.receiptNo?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q) ||
      r.company?.name?.toLowerCase().includes(q)
    )
  })

  readonly visibleRows = computed(() => {
    const start = (this.page - 1) * this.pageSize
    return this.filteredRows().slice(start, start + this.pageSize)
  })

  showingFrom() { return this.filteredRows().length === 0 ? 0 : (this.page - 1) * this.pageSize + 1 }
  showingTo()   { return Math.min(this.page * this.pageSize, this.filteredRows().length) }

  constructor() {
    this.http.get<CompanyRow[]>('/api/v1/billing/companies').pipe(takeUntilDestroyed())
      .subscribe(r => { this.companies.set(r); this.companyOpts.push(...r.map(c => ({ label: c.name, value: c.id }))) })
    this.http.get<{ items: ClientRow[] }>('/api/v1/clients', { params: { page: '1', pageSize: '200' } }).pipe(takeUntilDestroyed())
      .subscribe(r => this.clients.set(r.items))
    this.load()
  }

  load() {
    this.loading.set(true)
    this.openMenuId = null
    const params: any = { page: '1', pageSize: '200' }
    if (this.selCompany) params.companyId = this.selCompany
    if (this.selClient)  params.clientId  = this.selClient
    if (this.dateFrom)   params.from = this.dateFrom
    if (this.dateTo)     params.to   = this.dateTo
    this.http.get<{ items: ReceiptRow[] }>('/api/v1/billing/receipts', { params }).pipe(takeUntilDestroyed())
      .subscribe({ next: r => { this.receipts.set(r.items ?? []); this.loading.set(false) }, error: () => this.loading.set(false) })
  }

  resetFilters() {
    this.selCompany = ''; this.selClient = ''; this.dateFrom = ''; this.dateTo = ''
    this.load()
  }

  toggleMenu(id: string) { this.openMenuId = this.openMenuId === id ? null : id }

  menuAction(action: string, row: ReceiptRow) {
    this.openMenuId = null
    if (action === 'delete') { if (confirm('Delete this receipt?')) this.deleteReceipt(row.id) }
    if (action === 'view') this.router.navigateByUrl('/app/billing/receipts')
  }

  deleteReceipt(id: string) {
    this.http.delete(`/api/v1/billing/receipts/${id}`).pipe(takeUntilDestroyed())
      .subscribe({ next: () => this.load() })
  }

  openNewReceipt() { this.router.navigateByUrl('/app/billing/new-ad-hoc') }

  export() {
    const hdrs = ['Receipt No.','Company','Client','Receipt Date','Description','Amount','Bank Name','Unsettled','Other Charges']
    const rows = this.filteredRows().map(r => [r.receiptNo, r.company?.name, r.client?.legalName, r.receiptDate, r.description, r.amount, r.bankName, r.unsettledAmount, r.otherCharges])
    const csv = [hdrs, ...rows].map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'receipts.csv'
    a.click()
  }

  // Keep backward compat
  readonly submitting = signal(false)
  readonly error = signal<string | null>(null)
  reload() { this.load() }
}
