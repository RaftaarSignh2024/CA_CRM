import { CurrencyPipe, DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal, DestroyRef } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'

type VoucherRow = {
  id: string
  voucherNo: string
  date: string
  amount: number
  createdBy?: string
  description?: string
}

@Component({
  selector: 'app-my-vouchers-page',
  standalone: true,
  imports: [NgIf, NgFor, DatePipe, CurrencyPipe, DecimalPipe, FormsModule, ButtonModule, DropdownModule],
  styles: [`
    .page-hdr { display:flex; align-items:center; justify-content:space-between; margin-bottom:1.5rem; }
    .page-title { font-size:1.4rem; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:0.5rem; }
    .hdr-right { display:flex; flex-direction:column; align-items:flex-end; gap:0.5rem; }
    
    .default-chk { display:flex; align-items:center; gap:0.4rem; font-size:0.75rem; color:#64748b; cursor:pointer; }
    
    .btn-create { padding:0 1rem; height:2.2rem; border-radius:0.4rem; background:white; border:1px solid #16a34a; color:#16a34a; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s; }
    .btn-create:hover { background:#f0fdf4; }
    
    .btn-learn { padding:0 1rem; height:2.2rem; border-radius:0.4rem; background:#ef4444; border:1px solid #ef4444; color:white; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; transition:all 0.2s; }
    .btn-learn:hover { background:#dc2626; }

    .main-grid { display:flex; gap:1.5rem; align-items:flex-start; }
    .list-section { flex:1; min-width:0; }
    
    /* Filters */
    .filter-row { display:flex; align-items:center; gap:0.8rem; margin-bottom:1rem; }
    .filter-row ::ng-deep .p-dropdown { height:2.2rem; border-radius:0.3rem; min-width:140px; }
    .btn-search { padding:0 1rem; height:2.2rem; border-radius:0.4rem; background:white; border:1px solid #3b82f6; color:#3b82f6; font-size:0.8rem; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:0.4rem; }
    .btn-search:hover { background:#eff6ff; }

    /* Left Table */
    .tbl-container { border:1px solid #e2e8f0; border-radius:0.4rem; background:white; overflow:hidden; }
    .v-table { width:100%; border-collapse:collapse; font-size:0.8rem; }
    .v-table th { padding:0.75rem 1rem; text-align:left; font-weight:700; color:#475569; border-bottom:1px solid #e2e8f0; background:white; }
    .v-table td { padding:0.75rem 1rem; color:#1e293b; border-bottom:1px solid #f1f5f9; }
    .v-table tr:hover td { background:#f8fafc; cursor:pointer; }
    .v-table tr.selected td { background:#eff6ff; }
    
    .empty-msg { text-align:center; color:#64748b; padding:2rem; background:#f8fafc; }

    /* Right Preview Section */
    .preview-section { width:480px; border:1px solid #cbd5e1; background:white; padding:2rem; box-shadow:0 1px 3px rgba(0,0,0,0.05); }
    .pr-hdr { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:2rem; }
    
    .logo-box { border:1px solid #94a3b8; display:inline-block; }
    .logo-top { background:#1e3a8a; color:white; font-weight:700; padding:0.2rem 0.6rem; font-size:1rem; text-align:center; }
    .logo-bot { background:white; color:#1e3a8a; font-size:0.6rem; padding:0.1rem 0.6rem; text-align:center; letter-spacing:0.5px; }
    
    .comp-addr { text-align:right; font-size:0.65rem; color:#475569; line-height:1.6; max-width:240px; }
    
    .pr-title { text-align:center; font-size:1.1rem; font-weight:600; color:#475569; margin-bottom:1.5rem; letter-spacing:0.5px; }
    
    .pr-info { display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; font-size:0.8rem; color:#334155; margin-bottom:1rem; font-weight:600; }
    .pr-info .full { grid-column:span 2; }
    
    .inner-table { width:100%; border-collapse:collapse; font-size:0.8rem; margin-bottom:1rem; border:1px solid #cbd5e1; }
    .inner-table th, .inner-table td { border:1px solid #cbd5e1; padding:0.6rem; text-align:left; color:#1e293b; }
    .inner-table th { font-weight:600; background:white; }
    .inner-table td.right, .inner-table th.right { text-align:right; }
    
    .amt-word { font-size:0.8rem; color:#334155; font-weight:600; margin-bottom:3rem; }
    
    .signatory { text-align:right; font-size:0.75rem; color:#475569; font-weight:600; }
    .sign-line { display:inline-block; border-top:1px dashed #94a3b8; width:120px; margin-top:0.5rem; }

    /* FAB */
    .fab { position:fixed; right:2rem; bottom:2rem; width:3.2rem; height:3.2rem; border-radius:50%; background:#16a34a; border:0; color:white; font-size:1.3rem; cursor:pointer; box-shadow:0 4px 14px rgba(22,163,74,0.35); display:grid; place-items:center; z-index:50; }
  `],
  template: `
    <!-- Header -->
    <div class="page-hdr" style="align-items:flex-start">
      <div style="padding-top:0.4rem">
        <div style="font-size:0.75rem;color:#0ea5e9;margin-bottom:0.2rem">
          My Expense <span style="color:#64748b">» Expense Voucher(s)</span>
        </div>
        <div class="page-title">
          <span class="pi pi-copy" style="color:#1e293b;font-size:1.1rem"></span> My Voucher(s)
        </div>
      </div>
      <div style="display:flex; flex-direction:column; align-items:flex-end; gap:0.5rem">
        <label class="default-chk">
          <input type="checkbox" [(ngModel)]="makeDefault" /> Make this page default
        </label>
        <div style="display:flex; gap:0.6rem">
          <button class="btn-create" type="button">
            <span class="pi pi-plus"></span> Create New Voucher
          </button>
          <button class="btn-learn" type="button">
            <span class="pi pi-book"></span> Learn
          </button>
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <div class="main-grid">
      <!-- Left side list -->
      <div class="list-section">
        <div class="filter-row">
          <p-dropdown [options]="monthOpts" [(ngModel)]="selMonth" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          <p-dropdown [options]="yearOpts" [(ngModel)]="selYear" optionLabel="label" optionValue="value" appendTo="body"></p-dropdown>
          <button class="btn-search" type="button" (click)="search()">
            <span class="pi pi-search"></span> Search
          </button>
        </div>

        <div class="tbl-container">
          <table class="v-table">
            <thead>
              <tr>
                <th style="width:50px">#</th>
                <th>Voucher No.</th>
                <th>Voucher Date</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of visibleRows(); let i = index" [class.selected]="selectedRow?.id === row.id" (click)="selectRow(row)">
                <td>{{ i + 1 }}</td>
                <td style="font-weight:600;color:#0ea5e9">{{ row.voucherNo }}</td>
                <td>{{ row.date | date:'dd-MMM-yyyy' }}</td>
                <td style="font-weight:600">{{ row.amount | number:'1.0-0' }}</td>
              </tr>
              <tr *ngIf="visibleRows().length === 0">
                <td colspan="4" class="empty-msg">No Record found!!</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Right side preview -->
      <div class="preview-section">
        <div class="pr-hdr">
          <div class="logo-box">
            <div class="logo-top">STANFORD</div>
            <div class="logo-bot">Your Wealth Creator's</div>
          </div>
          <div class="comp-addr">
            STANFORD CAPITAL SERVICES<br/>
            124 | VEENA BEENA | STATION ROAD | BANDRA WEST | MUMBAI | 400050.<br/>
            accounts&#64;stanfordcapital.in | +91 22 4177 4177
          </div>
        </div>

        <div class="pr-title">EXPENSE VOUCHER</div>

        <div class="pr-info">
          <div>Voucher No. : <span style="font-weight:400">{{ selectedRow?.voucherNo || '' }}</span></div>
          <div style="text-align:right">Date : <span style="font-weight:400">{{ selectedRow ? (selectedRow.date | date:'dd-MM-yyyy') : '01-01-1970' }}</span></div>
          <div class="full">Created By : <span style="font-weight:400">{{ selectedRow?.createdBy || '' }}</span></div>
        </div>

        <table class="inner-table">
          <thead>
            <tr>
              <th style="width:40px">#</th>
              <th>Description</th>
              <th class="right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>{{ selectedRow?.description || '' }}</td>
              <td class="right">{{ selectedRow?.amount || 0 | number:'1.0-0' }}</td>
            </tr>
            <tr>
              <td colspan="2" class="right" style="font-weight:700">Total</td>
              <td class="right" style="font-weight:700">{{ selectedRow?.amount || 0 | number:'1.0-0' }}</td>
            </tr>
          </tbody>
        </table>

        <div class="amt-word">Amount in word: Only</div>

        <div class="signatory">
          <div>Authorised Signatory</div>
          <span class="sign-line"></span>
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
export class MyVouchersPageComponent {
  private readonly http = inject(HttpClient)

  makeDefault = false
  selMonth = 'May'
  selYear = '2026'

  monthOpts = [
    { label: 'Jan', value: 'Jan' }, { label: 'Feb', value: 'Feb' }, { label: 'Mar', value: 'Mar' },
    { label: 'Apr', value: 'Apr' }, { label: 'May', value: 'May' }, { label: 'Jun', value: 'Jun' },
    { label: 'Jul', value: 'Jul' }, { label: 'Aug', value: 'Aug' }, { label: 'Sep', value: 'Sep' },
    { label: 'Oct', value: 'Oct' }, { label: 'Nov', value: 'Nov' }, { label: 'Dec', value: 'Dec' },
  ]
  yearOpts = [
    { label: '2025', value: '2025' }, { label: '2026', value: '2026' }, { label: '2027', value: '2027' }
  ]

  readonly items = signal<VoucherRow[]>([])
  selectedRow: VoucherRow | null = null

  readonly visibleRows = computed(() => {
    return this.items()
  })

  private readonly destroyRef = inject(DestroyRef)

  constructor() {
    this.search()
  }

  search() {
    this.http.get<{ items: any[] }>('/api/v1/expenses/my', { params: { pageSize: '10' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(res => {
        const rows = (res.items || []).map((r, i) => ({
          id: r.id,
          voucherNo: 'VCH-' + (2000 + i),
          date: r.date,
          amount: r.amount,
          createdBy: r.loggedBy || 'Demo Admin',
          description: r.expenseTitle || 'Office supplies'
        }))
        this.items.set(rows)
        if (rows.length > 0) {
          this.selectedRow = rows[0]
        } else {
          this.selectedRow = null
        }
      })
  }

  selectRow(row: VoucherRow) {
    this.selectedRow = row
  }
}
