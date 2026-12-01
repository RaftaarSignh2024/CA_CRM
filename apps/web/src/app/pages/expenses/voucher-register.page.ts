import { CurrencyPipe, DatePipe, DecimalPipe, NgClass, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TooltipModule } from 'primeng/tooltip'

type VoucherRow = {
  id: string
  voucherNo: string
  date: string
  loggedBy: string
  businessName: string
  taskName: string
  amount: number
  approvalDate?: string | null
  approvalBy?: string | null
  paidDate?: string | null
  paidBy?: string | null
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID' | 'UNPAID'
  _checked?: boolean
}

@Component({
  selector: 'app-voucher-register-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, DatePipe, CurrencyPipe, DecimalPipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TooltipModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.5rem; }
    .page-title { font-size:1.4rem; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:0.5rem; }
    .hdr-right { display:flex; flex-direction:column; align-items:flex-end; gap:0.4rem; }
    .default-chk { display:flex; align-items:center; gap:0.4rem; font-size:0.75rem; color:#64748b; cursor:pointer; }
    .btn-export { padding:0 0.9rem; height:2.1rem; border-radius:0.4rem; background:white; border:1px solid #0ea5e9; color:#0ea5e9; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s; }
    .btn-export:hover { background:#f0f9ff; }

    /* Stat Cards */
    .stat-row { display:grid; grid-template-columns:repeat(4,1fr); gap:1rem; margin-bottom:1.5rem; }
    .st-card { display:flex; border-radius:0.4rem; overflow:hidden; border:1px solid transparent; background:white; }
    
    .st-icon { width:3rem; display:grid; place-items:center; flex-shrink:0; font-size:1.2rem; color:white; }
    .st-cnt { flex:1; display:flex; align-items:center; justify-content:space-between; padding:0 0.8rem; font-size:0.85rem; font-weight:600; }
    
    .st-card.orange { border-color:#f97316; }
    .st-card.orange .st-icon { background:#f97316; }
    .st-card.orange .st-cnt { color:#f97316; }

    .st-card.blue { border-color:#38bdf8; }
    .st-card.blue .st-icon { background:#38bdf8; }
    .st-card.blue .st-cnt { color:#38bdf8; }

    .st-card.green { border-color:#84cc16; }
    .st-card.green .st-icon { background:#84cc16; }
    .st-card.green .st-cnt { color:#84cc16; }

    .st-card.red { border-color:#ef4444; }
    .st-card.red .st-icon { background:#ef4444; }
    .st-card.red .st-cnt { color:#ef4444; }

    /* Filters */
    .filter-row { display:flex; align-items:center; gap:0.8rem; margin-bottom:1.5rem; border:1px solid #e2e8f0; padding:0.6rem; border-radius:0.4rem; }
    .filter-row ::ng-deep .p-dropdown { height:2.2rem; border-radius:0.3rem; }
    .filter-row ::ng-deep .p-dropdown .p-dropdown-label { font-size:0.8rem; padding:0.4rem 0.6rem; }
    .date-range-btn { padding:0 0.8rem; height:2.2rem; border:1px solid #d1d5db; border-radius:0.3rem; background:white; font-size:0.8rem; color:#475569; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }

    /* Main Layout */
    .main-grid { display:flex; gap:1.5rem; align-items:flex-start; }
    .table-section { flex:1; min-width:0; }
    .info-section { width:260px; border-left:4px solid #e2e8f0; padding-left:1.5rem; }
    .info-text { font-size:0.82rem; color:#475569; line-height:1.6; }
    .info-text strong { color:#1e293b; }

    /* Table Bar */
    .bulk-dd { margin-bottom:1rem; }
    .bulk-dd select { border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.4rem 0.8rem; font-size:0.8rem; color:#475569; outline:none; background:white; width:140px; }
    
    .tbl-ctrls { display:flex; align-items:center; justify-content:space-between; margin-bottom:0.8rem; font-size:0.8rem; color:#475569; }
    .entries-sel select { border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.2rem 0.4rem; outline:none; }
    .search-inp { border:1px solid #cbd5e1; border-radius:0.3rem; padding:0.3rem 0.6rem; width:200px; outline:none; }
    .search-inp:focus { border-color:#0ea5e9; }

    /* Table */
    .v-table { width:100%; border-collapse:collapse; font-size:0.78rem; }
    .v-table th { padding:0.75rem 0.5rem; text-align:center; font-weight:700; color:#475569; border-bottom:2px solid #e2e8f0; border-top:1px solid #e2e8f0; white-space:nowrap; }
    .v-table td { padding:0.75rem 0.5rem; text-align:center; color:#1e293b; border-bottom:1px solid #f1f5f9; }
    .v-table th .sort { opacity:0.3; font-size:0.6rem; margin-left:0.2rem; }
    
    .empty-msg { text-align:center; color:#64748b; padding:2rem; }

    /* Pagination */
    .pag-bar { display:flex; align-items:center; justify-content:space-between; margin-top:1rem; font-size:0.78rem; color:#64748b; }
    .pag-btns { display:flex; gap:0.2rem; }
    .pag-btn { padding:0.3rem 0.8rem; border:1px solid #e2e8f0; background:white; color:#64748b; font-size:0.75rem; cursor:pointer; }
    .pag-btn:first-child { border-radius:0.3rem 0 0 0.3rem; }
    .pag-btn:last-child { border-radius:0 0.3rem 0.3rem 0; }
    .pag-btn:disabled { opacity:0.5; cursor:not-allowed; }

    /* FAB */
    .fab { position:fixed; right:2rem; bottom:2rem; width:3rem; height:3rem; border-radius:50%; background:white; border:2px solid #16a34a; color:#16a34a; font-size:1.2rem; font-weight:bold; cursor:pointer; box-shadow:0 4px 10px rgba(0,0,0,0.1); display:grid; place-items:center; z-index:50; transition:all 0.2s; }
    .fab:hover { background:#f0fdf4; transform:scale(1.05); }
  `],
  template: `
    <div class="page-hdr">
      <div>
        <div style="font-size:0.75rem;color:#0ea5e9;margin-bottom:0.2rem">
          Manage Expense <span style="color:#64748b">» Voucher Register</span>
        </div>
        <div class="page-title">
          <span class="pi pi-align-justify" style="color:#1e293b;font-size:1.1rem"></span> Voucher Register
        </div>
      </div>
      <div class="hdr-right">
        <label class="default-chk">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <button class="btn-export" type="button">
          <span class="pi pi-download"></span> Export
        </button>
      </div>
    </div>

    <div class="stat-row">
      <div class="st-card orange">
        <div class="st-icon"><span class="pi pi-power-off"></span></div>
        <div class="st-cnt">
          <span>Vouchers till date</span>
          <span>{{ totalCount() }}</span>
        </div>
      </div>
      <div class="st-card blue">
        <div class="st-icon"><span class="pi pi-server"></span></div>
        <div class="st-cnt">
          <span>Vouchers this month</span>
          <span>{{ monthCount() }}</span>
        </div>
      </div>
      <div class="st-card green">
        <div class="st-icon"><span class="pi pi-check-square"></span></div>
        <div class="st-cnt">
          <span>Vouchers paid</span>
          <span>{{ paidCount() }}</span>
        </div>
      </div>
      <div class="st-card red">
        <div class="st-icon"><span class="pi pi-ban"></span></div>
        <div class="st-cnt">
          <span>Unpaid vouchers</span>
          <span>{{ unpaidCount() }}</span>
        </div>
      </div>
    </div>

    <div class="filter-row">
      <p-dropdown [options]="resourceOpts" [(ngModel)]="selResource" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
      <p-dropdown [options]="statusOpts" [(ngModel)]="selStatus" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
      <button class="date-range-btn" type="button">
        <span class="pi pi-calendar"></span>
        {{ dateFrom | date:'MMMM d, yyyy' }} – {{ dateTo | date:'MMMM d, yyyy' }}
        <span class="pi pi-caret-down" style="font-size:0.6rem"></span>
      </button>
    </div>

    <div class="main-grid">
      <div class="table-section">
        <div class="bulk-dd">
          <select>
            <option>Bulk Action</option>
          </select>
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

        <div style="overflow-x:auto">
          <table class="v-table">
            <thead>
              <tr>
                <th style="width:32px"><input type="checkbox" (change)="toggleAll($event)" /></th>
                <th style="width:50px"># <span class="pi pi-sort sort"></span></th>
                <th>Date <span class="pi pi-sort sort"></span></th>
                <th>Voucher No <span class="pi pi-sort sort"></span></th>
                <th>Voucher Created By <span class="pi pi-sort sort"></span></th>
                <th>Amount <span class="pi pi-sort sort"></span></th>
                <th>Status <span class="pi pi-sort sort"></span></th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of visibleRows(); let i = index">
                <td><input type="checkbox" [(ngModel)]="row._checked" /></td>
                <td>{{ (page-1)*pageSize + i + 1 }}</td>
                <td>{{ row.date | date:'dd-MMM-yyyy' }}</td>
                <td>{{ row.voucherNo }}</td>
                <td>{{ row.loggedBy }}</td>
                <td style="font-weight:600">{{ row.amount | currency:'INR':'symbol':'1.0-0' }}</td>
                <td style="font-weight:600" [ngClass]="{'text-red-500': row.status==='UNPAID', 'text-green-500': row.status==='PAID'}">{{ row.status }}</td>
              </tr>
              <tr *ngIf="visibleRows().length === 0">
                <td colspan="7" class="empty-msg">No Records Found !!</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pag-bar">
          <div>Showing {{ showingFrom() }} to {{ showingTo() }} of {{ filteredRows().length }} entries</div>
          <div class="pag-btns">
            <button class="pag-btn" [disabled]="page===1" (click)="page=page-1">← Previous</button>
            <button class="pag-btn" [disabled]="showingTo() >= filteredRows().length" (click)="page=page+1">Next →</button>
          </div>
        </div>
      </div>

      <div class="info-section">
        <div class="info-text">
          Here are the list of voucher created by your team members. From this section you can simply mark the vouchers status to <strong>Paid</strong> or <strong>Unpaid</strong>.
        </div>
      </div>
    </div>

    <!-- FAB -->
    <button class="fab" type="button" title="Create New Voucher">
      <span class="pi pi-plus"></span>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class VoucherRegisterPageComponent {
  private readonly http = inject(HttpClient)

  makeDefault = false
  searchQ = ''
  page = 1
  pageSize = 50
  selResource = 'all'
  selStatus = 'all'
  dateFrom = new Date(2026, 1, 1) // Feb 1, 2026
  dateTo = new Date(2026, 4, 7) // May 7, 2026

  resourceOpts = [{ label: 'Filter by Resource', value: 'all' }]
  statusOpts = [{ label: 'Filter by Status', value: 'all' }, { label: 'Paid', value: 'PAID' }, { label: 'Unpaid', value: 'UNPAID' }]

  readonly items = signal<VoucherRow[]>([])

  readonly filteredRows = computed(() => {
    const q = this.searchQ.toLowerCase()
    let rows = this.items()
    if (this.selStatus !== 'all') {
      rows = rows.filter(r => r.status === this.selStatus)
    }
    if (!q) return rows
    return rows.filter(r => 
      r.voucherNo.toLowerCase().includes(q) ||
      r.loggedBy.toLowerCase().includes(q)
    )
  })

  readonly visibleRows = computed(() => {
    const start = (this.page - 1) * this.pageSize
    return this.filteredRows().slice(start, start + this.pageSize)
  })

  readonly totalCount  = computed(() => this.items().length)
  readonly monthCount  = computed(() => {
    const now = new Date()
    return this.items().filter(r => {
      const d = new Date(r.date)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    }).length
  })
  readonly paidCount   = computed(() => this.items().filter(r => r.status === 'PAID').length)
  readonly unpaidCount = computed(() => this.items().filter(r => r.status === 'UNPAID').length)

  constructor() {
    this.http.get<{ items: any[] }>('/api/v1/expenses/my', { params: { pageSize: '1000' } })
      .pipe(takeUntilDestroyed())
      .subscribe(res => {
        this.items.set((res.items || []).map((r, i) => ({
          id: r.id,
          voucherNo: `VCH-${1000 + i}`,
          date: r.date,
          loggedBy: r.loggedBy || 'System User',
          businessName: r.businessName || '—',
          taskName: r.taskName || '—',
          amount: r.amount,
          status: r.status === 'PAID' ? 'PAID' : 'UNPAID' // Simplified status for this view
        })))
      })
  }

  showingFrom() { return this.filteredRows().length ? (this.page - 1) * this.pageSize + 1 : 0 }
  showingTo() { return Math.min(this.page * this.pageSize, this.filteredRows().length) }

  toggleAll(e: any) {
    const checked = e.target.checked
    this.items.update(rows => rows.map(r => ({ ...r, _checked: checked })))
  }
}
