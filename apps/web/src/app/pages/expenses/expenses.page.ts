import { CurrencyPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'

type ExpenseRow = {
  id: string; date: string; amount: number; status: string
  expenseType?: string; loggedBy?: string; businessName?: string
  taskName?: string; expenseTitle?: string; description?: string
  category?: { id: string; name: string }
}

@Component({
  selector: 'app-expenses-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, CurrencyPipe, DecimalPipe, FormsModule, ButtonModule, DropdownModule, InputTextModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.5rem; }
    .page-title { font-size:1.4rem; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:0.5rem; }
    .hdr-right { display:flex; align-items:center; gap:0.8rem; }
    
    .default-chk { display:flex; align-items:center; gap:0.4rem; font-size:0.75rem; color:#64748b; cursor:pointer; }
    
    .btn-create { padding:0 1rem; height:2.2rem; border-radius:0.4rem; background:white; border:1px solid #16a34a; color:#16a34a; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s; }
    .btn-create:hover { background:#f0fdf4; }
    
    .btn-export { padding:0 1rem; height:2.2rem; border-radius:0.4rem; background:white; border:1px solid #0ea5e9; color:#0ea5e9; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s; }
    .btn-export:hover { background:#f0f9ff; }
    
    .btn-learn { padding:0 1rem; height:2.2rem; border-radius:0.4rem; background:#ef4444; border:1px solid #ef4444; color:white; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s; }
    .btn-learn:hover { background:#dc2626; }

    /* Stat Cards */
    .stat-row { display:grid; grid-template-columns:repeat(4,1fr); gap:1rem; margin-bottom:1.5rem; }
    .st-card { display:flex; border-radius:0.4rem; overflow:hidden; border:1px solid transparent; background:white; cursor:pointer; transition:all 0.2s; }
    
    .st-icon { width:3.5rem; display:grid; place-items:center; flex-shrink:0; font-size:1.4rem; color:white; }
    .st-cnt { flex:1; display:flex; align-items:center; justify-content:space-between; padding:0 1rem; font-size:0.9rem; font-weight:600; }
    
    .st-card.orange { border-color:#f97316; }
    .st-card.orange .st-icon { background:#f97316; }
    .st-card.orange .st-cnt { color:#f97316; }
    .st-card.orange.active { box-shadow:0 0 0 2px rgba(249,115,22,0.3); }

    .st-card.green { border-color:#84cc16; }
    .st-card.green .st-icon { background:#84cc16; }
    .st-card.green .st-cnt { color:#84cc16; }
    .st-card.green.active { box-shadow:0 0 0 2px rgba(132,204,22,0.3); }

    .st-card.red { border-color:#ef4444; }
    .st-card.red .st-icon { background:#ef4444; }
    .st-card.red .st-cnt { color:#ef4444; }
    .st-card.red.active { box-shadow:0 0 0 2px rgba(239,68,68,0.3); }

    .st-card.blue { border-color:#38bdf8; }
    .st-card.blue .st-icon { background:#38bdf8; }
    .st-card.blue .st-cnt { color:#38bdf8; }
    .st-card.blue.active { box-shadow:0 0 0 2px rgba(56,189,248,0.3); }

    /* Info box */
    .info-box { border-left:4px solid #cbd5e1; padding-left:1rem; margin-bottom:1.5rem; }
    .info-box p { font-size:0.85rem; color:#475569; margin:0 0 0.3rem 0; font-weight:500; }
    .info-box small { font-size:0.75rem; color:#94a3b8; }

    /* Filters */
    .filter-row { display:flex; align-items:center; gap:0.8rem; margin-bottom:1.5rem; }
    .filter-row ::ng-deep .p-dropdown { height:2.2rem; border-radius:0.3rem; min-width:180px; }
    .filter-row ::ng-deep .p-dropdown .p-dropdown-label { font-size:0.8rem; padding:0.4rem 0.6rem; }
    .date-range-btn { padding:0 0.8rem; height:2.2rem; border:1px solid #d1d5db; border-radius:0.3rem; background:white; font-size:0.8rem; color:#475569; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }

    /* Table Container & Tabs */
    .tbl-container { border:1px solid #e2e8f0; border-radius:0.4rem; background:white; overflow:hidden; }
    
    .sub-tabs { display:flex; border-bottom:1px solid #e2e8f0; background:#f8fafc; }
    .sub-tab { padding:0.8rem 1.5rem; font-size:0.85rem; font-weight:700; cursor:pointer; background:transparent; border:0; color:#475569; border-right:1px solid #e2e8f0; transition:all 0.2s; }
    .sub-tab.active { background:#0f172a; color:white; border-right-color:#0f172a; }

    .tbl-ctrls { display:flex; align-items:center; justify-content:space-between; padding:1rem; font-size:0.8rem; color:#475569; }
    .entries-sel select { border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.2rem 0.4rem; outline:none; }
    .search-inp { border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.3rem 0.6rem; width:220px; outline:none; }
    .search-inp:focus { border-color:#0ea5e9; }

    /* Table */
    .exp-table { width:100%; border-collapse:collapse; font-size:0.78rem; }
    .exp-table th { padding:0.75rem 0.5rem; text-align:center; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; border-top:1px solid #e2e8f0; white-space:nowrap; background:white; }
    .exp-table td { padding:0.75rem 0.5rem; text-align:center; color:#1e293b; border-bottom:1px solid #f1f5f9; vertical-align:middle; }
    .exp-table th .sort { opacity:0.3; font-size:0.6rem; margin-left:0.2rem; }
    
    .t-add-btn { width:2.2rem; height:2.2rem; border-radius:50%; background:white; border:2px solid #16a34a; color:#16a34a; display:grid; place-items:center; cursor:pointer; font-size:1rem; font-weight:bold; }
    .t-add-btn.mini { width:1.6rem; height:1.6rem; font-size:0.8rem; border-width:1px; }

    .empty-msg { text-align:center; color:#64748b; padding:2.5rem; }

    /* Pagination */
    .pag-bar { display:flex; align-items:center; justify-content:space-between; padding:1rem; font-size:0.78rem; color:#64748b; }
    .pag-btns { display:flex; gap:0.2rem; }
    .pag-btn { padding:0.35rem 0.8rem; border:1px solid #e2e8f0; background:white; color:#64748b; font-size:0.75rem; cursor:pointer; }
    .pag-btn:first-child { border-radius:0.3rem 0 0 0.3rem; }
    .pag-btn:last-child { border-radius:0 0.3rem 0.3rem 0; }
    .pag-btn:disabled { opacity:0.5; cursor:not-allowed; }
  `],
  template: `
    <!-- Header -->
    <div class="page-hdr" style="align-items:flex-start">
      <div style="padding-top:0.4rem">
        <div style="font-size:0.75rem;color:#0ea5e9;margin-bottom:0.2rem">
          My Expense <span style="color:#64748b">» Expense Book</span>
        </div>
        <div class="page-title">
          <span class="pi pi-server" style="color:#1e293b;font-size:1.1rem"></span> Expense Book
        </div>
      </div>
      <div style="display:flex; flex-direction:column; align-items:flex-end; gap:0.5rem">
        <label class="default-chk">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <div style="display:flex; gap:0.6rem">
          <button class="btn-create" type="button" (click)="openCreate()">
            <span class="pi pi-plus"></span> Create New Expense(s)
          </button>
          <button class="btn-export" type="button" (click)="export()">
            <span class="pi pi-download"></span> Export
          </button>
          <button class="btn-learn" type="button">
            <span class="pi pi-book"></span> Learn
          </button>
        </div>
      </div>
    </div>

    <!-- Stat cards -->
    <div class="stat-row">
      <div class="st-card orange" [class.active]="activeTab==='pending'" (click)="setTab('pending')">
        <div class="st-icon"><span class="pi pi-exclamation-triangle"></span></div>
        <div class="st-cnt">
          <span>Approval Pending</span>
          <span>₹{{ pendingAmt() | number:'1.0-0' }}</span>
        </div>
      </div>
      <div class="st-card green" [class.active]="activeTab==='approved'" (click)="setTab('approved')">
        <div class="st-icon"><span class="pi pi-check-square"></span></div>
        <div class="st-cnt">
          <span>Approved</span>
          <span>₹{{ approvedAmt() | number:'1.0-0' }}</span>
        </div>
      </div>
      <div class="st-card red" [class.active]="activeTab==='rejected'" (click)="setTab('rejected')">
        <div class="st-icon"><span class="pi pi-ban"></span></div>
        <div class="st-cnt">
          <span>Rejected</span>
          <span>₹{{ rejectedAmt() | number:'1.0-0' }}</span>
        </div>
      </div>
      <div class="st-card blue" [class.active]="activeTab==='all'" (click)="setTab('all')">
        <div class="st-icon"><span class="pi pi-list"></span></div>
        <div class="st-cnt">
          <span>All</span>
          <span>₹{{ totalAmt() | number:'1.0-0' }}</span>
        </div>
      </div>
    </div>

    <!-- Info box -->
    <div class="info-box">
      <p>Expense book contain the list of all the expenses which has been booked by team members against some task.</p>
      <small>From this screen either accept and reject the expenses.</small>
    </div>

    <!-- Filters -->
    <div class="filter-row">
      <p-dropdown [options]="resourceOpts" [(ngModel)]="selResource" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
      <p-dropdown [options]="customerOpts" [(ngModel)]="selCustomer" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
      <button class="date-range-btn" type="button">
        <span class="pi pi-calendar"></span>
        {{ dateFrom | date:'MMMM d, yyyy' }} – {{ dateTo | date:'MMMM d, yyyy' }}
      </button>
    </div>

    <!-- Main Container -->
    <div class="tbl-container">
      <div class="sub-tabs">
        <button class="sub-tab" [class.active]="activeTab==='pending'" (click)="setTab('pending')">
          Pending Expense ({{ pendingRows().length }})
        </button>
        <button class="sub-tab" [class.active]="activeTab==='approved'" (click)="setTab('approved')">
          Approved Expense ({{ approvedRows().length }})
        </button>
        <button class="sub-tab" [class.active]="activeTab==='rejected'" (click)="setTab('rejected')">
          Rejected Expense ({{ rejectedRows().length }})
        </button>
      </div>

      <div class="tbl-ctrls">
        <div class="entries-sel">
          Show
          <select [(ngModel)]="pageSize" (change)="page=1">
            <option *ngFor="let n of [10,25,50,100]" [value]="n">{{ n }}</option>
          </select>
          entries
        </div>
        <div>
          Search: <input class="search-inp" [(ngModel)]="searchQ" (input)="page=1" />
        </div>
      </div>

      <div style="overflow-x:auto;position:relative">
        <table class="exp-table">
          <thead>
            <tr>
              <th style="width:32px"><input type="checkbox" (change)="toggleAll($event)" /></th>
              <th># <span class="pi pi-sort sort"></span></th>
              <th>Expense Type <span class="pi pi-sort sort"></span></th>
              <th>Date <span class="pi pi-sort sort"></span></th>
              <th>Logged by <span class="pi pi-sort sort"></span></th>
              <th>Business Name <span class="pi pi-sort sort"></span></th>
              <th>Task Name <span class="pi pi-sort sort"></span></th>
              <th>Expenses Title <span class="pi pi-sort sort"></span></th>
              <th>Description <span class="pi pi-sort sort"></span></th>
              <th>Amount <span class="pi pi-sort sort"></span></th>
              <th style="width:50px;text-align:center">
                <button class="t-add-btn" (click)="openCreate()"><span class="pi pi-plus"></span></button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of visibleRows(); let i = index">
              <td><input type="checkbox" [(ngModel)]="row._checked" /></td>
              <td>{{ (page-1)*pageSize + i + 1 }}</td>
              <td style="font-weight:600">{{ row.expenseType || row.category?.name || '—' }}</td>
              <td>{{ row.date | date:'dd-MMM-yyyy' }}</td>
              <td>{{ row.loggedBy || '—' }}</td>
              <td>{{ row.businessName || '—' }}</td>
              <td>{{ row.taskName || '—' }}</td>
              <td>{{ row.expenseTitle || '—' }}</td>
              <td>{{ row.description || '—' }}</td>
              <td style="font-weight:600">{{ row.amount | currency:'INR':'symbol':'1.0-0' }}</td>
              <td style="text-align:center">
                <button class="t-add-btn mini"><span class="pi pi-plus"></span></button>
              </td>
            </tr>
            <tr *ngIf="visibleRows().length===0">
              <td colspan="11" class="empty-msg">No Records Found !!</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pag-bar">
        <div>Showing {{ showFrom() }} to {{ showTo() }} of {{ tabRows().length }} entries</div>
        <div class="pag-btns">
          <button class="pag-btn" [disabled]="page===1" (click)="page=page-1">← Previous</button>
          <button class="pag-btn" [disabled]="showTo()>=tabRows().length" (click)="page=page+1">Next →</button>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExpensesPageComponent {
  private readonly http = inject(HttpClient)
  private readonly router = inject(Router)

  makeDefault = false
  activeTab: 'pending' | 'approved' | 'rejected' | 'all' = 'pending'
  searchQ = ''
  page = 1
  pageSize = 50
  selResource = 'all'
  selCustomer = 'all'
  dateFrom = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  dateTo   = new Date()

  resourceOpts = [{ label: 'Filter by Resource', value: 'all' }]
  customerOpts = [{ label: 'Filter by Customer', value: 'all' }]

  readonly items   = signal<(ExpenseRow & { _checked?: boolean })[]>([])
  readonly loading = signal(false)

  readonly pendingRows  = computed(() => this.items().filter(r => r.status?.toLowerCase() === 'pending'))
  readonly approvedRows = computed(() => this.items().filter(r => r.status?.toLowerCase() === 'approved'))
  readonly rejectedRows = computed(() => this.items().filter(r => r.status?.toLowerCase() === 'rejected'))

  readonly pendingAmt  = computed(() => this.pendingRows().reduce((s, r)  => s + (r.amount ?? 0), 0))
  readonly approvedAmt = computed(() => this.approvedRows().reduce((s, r) => s + (r.amount ?? 0), 0))
  readonly rejectedAmt = computed(() => this.rejectedRows().reduce((s, r) => s + (r.amount ?? 0), 0))
  readonly totalAmt    = computed(() => this.items().reduce((s, r)        => s + (r.amount ?? 0), 0))

  readonly tabRows = computed(() => {
    let rows = this.activeTab === 'pending'  ? this.pendingRows()
             : this.activeTab === 'approved' ? this.approvedRows()
             : this.activeTab === 'rejected' ? this.rejectedRows()
             : this.items()
    const q = this.searchQ.toLowerCase()
    if (!q) return rows
    return rows.filter(r =>
      r.expenseType?.toLowerCase().includes(q) ||
      r.loggedBy?.toLowerCase().includes(q) ||
      r.taskName?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q)
    )
  })

  readonly visibleRows = computed(() => {
    const s = (this.page - 1) * this.pageSize
    return this.tabRows().slice(s, s + this.pageSize)
  })

  showFrom() { return this.tabRows().length === 0 ? 0 : (this.page - 1) * this.pageSize + 1 }
  showTo()   { return Math.min(this.page * this.pageSize, this.tabRows().length) }

  constructor() { this.reload() }

  reload() {
    this.loading.set(true)
    this.http.get<{ items: ExpenseRow[] }>('/api/v1/expenses/my', { params: { page: '1', pageSize: '200' } })
      .pipe(takeUntilDestroyed())
      .subscribe({ next: r => { this.items.set(r.items ?? []); this.loading.set(false) }, error: () => this.loading.set(false) })
  }

  setTab(tab: 'pending' | 'approved' | 'rejected' | 'all') {
    this.activeTab = tab
    this.page = 1
  }

  toggleAll(e: Event) {
    const checked = (e.target as HTMLInputElement).checked
    this.items.update(rows => rows.map(r => ({ ...r, _checked: checked })))
  }

  openCreate() { this.router.navigateByUrl('/app/expenses/new') }

  export() {
    const hdrs = ['#','Expense Type','Date','Logged by','Business Name','Task Name','Expenses Title','Description','Amount']
    const rows = this.tabRows().map((r, i) => [i+1, r.expenseType||'', r.date, r.loggedBy||'', r.businessName||'', r.taskName||'', r.expenseTitle||'', r.description||'', r.amount])
    const csv = [hdrs, ...rows].map(r => r.join(',')).join('\n')
    const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)
    a.download = 'expense-book.csv'; a.click()
  }

  // Keep compat
  readonly categories = signal<any[]>([])
  formDate = ''; formCategoryId = ''; formAmount = ''; formDescription = ''
  create() {}
}
