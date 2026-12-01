import { CurrencyPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'

type OutstandingRow = {
  invoiceId: string; invoiceDate: string; invoiceNo: string
  clientName: string; billDescription: string
  billAmount: number; receiptFee: number; tdsAmount: number
  waivedOff: number; creditAmount: number; debitAmount: number
  balance: number; lastMailSentOn?: string
}

@Component({
  selector: 'app-billing-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, DatePipe, CurrencyPipe, DecimalPipe, ButtonModule, DropdownModule, InputTextModule],
  styles: [`
    .stat-cards {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.75rem;
      margin-bottom: 1.1rem;
    }
    .stat-card {
      border-radius: 0.6rem;
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 0.75rem 1rem;
      cursor: pointer;
      border: 2px solid transparent;
    }
    .stat-card.blue   { background: #e0f2fe; border-color: #38bdf8; }
    .stat-card.orange { background: #fff7ed; border-color: #fb923c; }
    .stat-card.green  { background: #d1fae5; border-color: #34d399; }
    .stat-card.red    { background: #fef2f2; border-color: #f87171; }

    .stat-icon {
      width: 2.4rem;
      height: 2.4rem;
      border-radius: 0.45rem;
      display: grid;
      place-items: center;
      font-size: 1.05rem;
      flex-shrink: 0;
    }
    .stat-icon.blue   { background: #0ea5e9; color: white; }
    .stat-icon.orange { background: #f97316; color: white; }
    .stat-icon.green  { background: #10b981; color: white; }
    .stat-icon.red    { background: #ef4444; color: white; }

    .stat-label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    .stat-val   { font-size: 1.15rem; font-weight: 800; color: #0f172a; }

    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 0.75rem;
    }
    .filter-bar ::ng-deep .p-dropdown { height: 2.1rem; }
    .filter-bar ::ng-deep .p-dropdown .p-dropdown-label { font-size: 0.8rem; padding: 0.3rem 0.6rem; }

    .period-label { font-size: 0.8rem; font-weight: 600; color: #374151; }
    .period-inp   { border: 1px solid #e2e8f0; border-radius: 0.45rem; padding: 0.3rem 0.55rem; font-size: 0.8rem; color: #374151; }

    .btn-search {
      padding: 0 0.9rem; height: 2.1rem; border-radius: 0.45rem;
      background: #0ea5e9; border: 0; color: white; font-size: 0.8rem;
      font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.35rem;
    }
    .btn-export {
      padding: 0 0.9rem; height: 2.1rem; border-radius: 0.45rem;
      background: #16a34a; border: 0; color: white; font-size: 0.8rem;
      font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 0.35rem;
    }
    .w-160 { min-width: 160px; }
    .w-100 { min-width: 100px; }
    .w-130 { min-width: 130px; }

    .tbl-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 0.5rem;
      font-size: 0.8rem;
      color: #374151;
    }
    .search-inp { border: 1px solid #e2e8f0; border-radius: 0.45rem; padding: 0.3rem 0.6rem; font-size: 0.8rem; width: 180px; }

    .reg-table { width: 100%; border-collapse: collapse; font-size: 0.78rem; }
    .reg-table th { background: #f8fafc; border: 1px solid #e2e8f0; padding: 0.5rem 0.55rem; text-align: left; font-weight: 700; color: #374151; white-space: nowrap; }
    .reg-table td { border: 1px solid #e2e8f0; padding: 0.42rem 0.55rem; color: #475569; vertical-align: middle; }
    .reg-table tr:hover td { background: #f8fafc; }
    .reg-table .r { text-align: right; }
    .reg-table .balance-pos { color: #dc2626; font-weight: 700; }
    .reg-table .balance-zero { color: #059669; font-weight: 700; }

    .empty-msg { text-align: center; padding: 2.5rem; color: #94a3b8; font-size: 0.85rem; }

    .pag-bar { display: flex; align-items: center; justify-content: space-between; margin-top: 0.6rem; font-size: 0.78rem; color: #64748b; }
    .pag-btns { display: flex; gap: 0.4rem; }
    .pag-btn  { padding: 0.3rem 0.75rem; border: 1px solid #e2e8f0; border-radius: 0.4rem; background: white; font-size: 0.78rem; cursor: pointer; color: #374151; }
    .pag-btn:disabled { opacity: 0.4; cursor: not-allowed; }

    .act-btn { background: none; border: none; cursor: pointer; color: #64748b; padding: 0.15rem 0.3rem; border-radius: 0.3rem; }
    .act-btn:hover { color: #0ea5e9; background: #f0f9ff; }

    .sort-arrow { opacity: 0.35; font-size: 0.65rem; margin-left: 0.2rem; cursor: pointer; }
  `],
  template: `
    <!-- Header -->
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.75rem">
      <div>
        <div style="font-size:0.75rem;color:#64748b">Billing</div>
        <div style="font-size:1.2rem;font-weight:800;color:#0f172a;display:flex;align-items:center;gap:0.4rem">
          <span style="color:#0ea5e9">₹</span> Billing/Outstanding Register
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:0.75rem">
        <label style="display:flex;align-items:center;gap:0.4rem;font-size:0.78rem;color:#475569;cursor:pointer">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <button style="padding:0 0.9rem;height:2.2rem;border-radius:0.5rem;background:#16a34a;border:0;color:white;font-size:0.8rem;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:0.4rem" type="button">
          <span class="pi pi-upload"></span> Import Billing
        </button>
      </div>
    </div>

    <!-- Stat cards -->
    <div class="stat-cards">
      <div class="stat-card blue" (click)="filterActive='ready'">
        <div class="stat-icon blue"><span class="pi pi-bell"></span></div>
        <div>
          <div class="stat-label">Ready To Bill</div>
          <div class="stat-val">{{ stats().readyToBill }}</div>
        </div>
      </div>
      <div class="stat-card orange" (click)="filterActive='billed'">
        <div class="stat-icon orange"><span class="pi pi-tag"></span></div>
        <div>
          <div class="stat-label">Task Billed</div>
          <div class="stat-val">{{ stats().taskBilled }}</div>
        </div>
      </div>
      <div class="stat-card green" (click)="filterActive='receipt'">
        <div class="stat-icon green"><span class="pi pi-check-square"></span></div>
        <div>
          <div class="stat-label">Receipt Fee</div>
          <div class="stat-val">{{ stats().receiptFee }}</div>
        </div>
      </div>
      <div class="stat-card red" (click)="filterActive='due'">
        <div class="stat-icon red"><span class="pi pi-exclamation-triangle"></span></div>
        <div>
          <div class="stat-label">Amount Due</div>
          <div class="stat-val">{{ stats().amountDue | number }}</div>
        </div>
      </div>
    </div>

    <!-- Filter bar -->
    <div class="filter-bar">
      <p-dropdown [options]="companyOpts" [(ngModel)]="selCompany" optionLabel="label" optionValue="value" appendTo="body" styleClass="w-160"></p-dropdown>
      <p-dropdown [options]="customerOpts" [(ngModel)]="selCustomer" optionLabel="label" optionValue="value" appendTo="body" styleClass="w-100"></p-dropdown>
      <p-dropdown [options]="invoiceTypeOpts" [(ngModel)]="selInvoiceType" optionLabel="label" optionValue="value" appendTo="body" styleClass="w-130"></p-dropdown>
      <span class="period-label">Period:</span>
      <input class="period-inp" type="date" [(ngModel)]="periodFrom" />
      <input class="period-inp" type="date" [(ngModel)]="periodTo" />
      <button class="btn-search" type="button" (click)="load()">
        <span class="pi pi-search"></span> Search
      </button>
      <button class="btn-export" type="button" (click)="export()">
        <span class="pi pi-download"></span> Export
      </button>
    </div>

    <!-- Table top bar -->
    <div class="tbl-bar">
      <div style="display:flex;align-items:center;gap:0.5rem">
        Show
        <select [(ngModel)]="pageSize" (change)="load()" style="border:1px solid #e2e8f0;border-radius:0.4rem;padding:0.2rem 0.4rem;font-size:0.8rem">
          <option *ngFor="let n of pageSizeOpts" [value]="n">{{ n }}</option>
        </select>
        entries
      </div>
      <div style="display:flex;align-items:center;gap:0.5rem">
        Search: <input class="search-inp" [(ngModel)]="searchQ" placeholder="Search..." (input)="applySearch()" />
      </div>
    </div>

    <!-- Table -->
    <div style="overflow-x:auto">
      <table class="reg-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Customer <span class="sort-arrow pi pi-sort"></span></th>
            <th>Invoice Date <span class="sort-arrow pi pi-sort"></span></th>
            <th>Bill No. <span class="sort-arrow pi pi-sort"></span></th>
            <th>Bill Description <span class="sort-arrow pi pi-sort"></span></th>
            <th class="r">Bill Amount <span class="sort-arrow pi pi-sort"></span></th>
            <th class="r">Receipt Fee <span class="sort-arrow pi pi-sort"></span></th>
            <th class="r">TDS <span class="sort-arrow pi pi-sort"></span></th>
            <th class="r">Waived-off <span class="sort-arrow pi pi-sort"></span></th>
            <th class="r">Credit Amount <span class="sort-arrow pi pi-sort"></span></th>
            <th class="r">Debit Amount <span class="sort-arrow pi pi-sort"></span></th>
            <th class="r">Balance <span class="sort-arrow pi pi-sort"></span></th>
            <th>Last mail sent on <span class="sort-arrow pi pi-sort"></span></th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of visibleRows(); let i = index">
            <td>{{ (page - 1) * pageSize + i + 1 }}</td>
            <td>{{ row.clientName }}</td>
            <td>{{ row.invoiceDate | date:'dd-MMM-yyyy' }}</td>
            <td>{{ row.invoiceNo }}</td>
            <td>{{ row.billDescription }}</td>
            <td class="r">{{ row.billAmount | currency:'INR':'symbol':'1.2-2' }}</td>
            <td class="r">{{ row.receiptFee | currency:'INR':'symbol':'1.2-2' }}</td>
            <td class="r">{{ row.tdsAmount | currency:'INR':'symbol':'1.2-2' }}</td>
            <td class="r">{{ row.waivedOff | currency:'INR':'symbol':'1.2-2' }}</td>
            <td class="r">{{ row.creditAmount | currency:'INR':'symbol':'1.2-2' }}</td>
            <td class="r">{{ row.debitAmount | currency:'INR':'symbol':'1.2-2' }}</td>
            <td class="r" [class.balance-pos]="row.balance > 0" [class.balance-zero]="row.balance === 0">
              {{ row.balance | currency:'INR':'symbol':'1.2-2' }}
            </td>
            <td>{{ row.lastMailSentOn ? (row.lastMailSentOn | date:'dd-MMM-yyyy') : '—' }}</td>
            <td>
              <button class="act-btn" title="View"><span class="pi pi-eye" style="font-size:0.8rem"></span></button>
              <button class="act-btn" title="Edit"><span class="pi pi-pencil" style="font-size:0.8rem"></span></button>
              <button class="act-btn" title="Mail"><span class="pi pi-envelope" style="font-size:0.8rem"></span></button>
            </td>
          </tr>
          <tr *ngIf="visibleRows().length === 0">
            <td colspan="14" class="empty-msg">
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
        <button class="pag-btn" [disabled]="page === 1" (click)="page = page - 1">← Previous</button>
        <button class="pag-btn" [disabled]="showingTo() >= filteredRows().length" (click)="page = page + 1">Next →</button>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BillingPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)

  makeDefault = false
  filterActive = ''
  searchQ = ''
  page = 1
  pageSize = 50
  pageSizeOpts = [10, 25, 50, 100]
  periodFrom = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  periodTo   = new Date().toISOString().slice(0, 10)
  selCompany    = 'all'
  selCustomer   = 'all'
  selInvoiceType = 'all'

  companyOpts     = [{ label: 'Select Company', value: 'all' }]
  customerOpts    = [{ label: 'All', value: 'all' }]
  invoiceTypeOpts = [{ label: 'All Invoice', value: 'all' }, { label: 'Proforma', value: 'proforma' }, { label: 'Regular', value: 'regular' }]

  readonly loading = signal(false)
  readonly rows    = signal<OutstandingRow[]>([])

  readonly stats = signal({ readyToBill: 0, taskBilled: 0, receiptFee: 0, amountDue: 0 })

  readonly filteredRows = computed(() => {
    const q = this.searchQ.toLowerCase()
    if (!q) return this.rows()
    return this.rows().filter(r =>
      r.clientName.toLowerCase().includes(q) ||
      r.invoiceNo.toLowerCase().includes(q) ||
      r.billDescription.toLowerCase().includes(q)
    )
  })

  readonly visibleRows = computed(() => {
    const start = (this.page - 1) * this.pageSize
    return this.filteredRows().slice(start, start + this.pageSize)
  })

  showingFrom() { return this.filteredRows().length === 0 ? 0 : (this.page - 1) * this.pageSize + 1 }
  showingTo()   { return Math.min(this.page * this.pageSize, this.filteredRows().length) }

  constructor() { this.load() }

  load() {
    this.loading.set(true)
    this.page = 1
    this.http.get<{ items: OutstandingRow[]; stats?: any }>('/api/v1/billing/outstanding', {
      params: { from: this.periodFrom, to: this.periodTo }
    })
    .pipe(takeUntilDestroyed())
    .subscribe({
      next: (res) => {
        this.rows.set(res.items ?? [])
        if (res.stats) this.stats.set(res.stats)
        const due = (res.items ?? []).reduce((s, r) => s + (r.balance ?? 0), 0)
        this.stats.update(s => ({ ...s, amountDue: due }))
        this.loading.set(false)
      },
      error: () => this.loading.set(false),
    })
  }

  applySearch() { this.page = 1 }

  export() {
    const headers = ['#','Customer','Invoice Date','Bill No.','Bill Description','Bill Amount','Receipt Fee','TDS','Waived-off','Credit Amount','Debit Amount','Balance']
    const rows = this.filteredRows().map((r, i) => [
      i + 1, r.clientName, r.invoiceDate, r.invoiceNo, r.billDescription,
      r.billAmount, r.receiptFee, r.tdsAmount, r.waivedOff, r.creditAmount, r.debitAmount, r.balance
    ])
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'billing-register.csv'
    a.click()
  }

  balanceSeverity(b: number) { return b > 0 ? 'warn' : 'success' }
}
