import { DecimalPipe, DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { CalendarModule } from 'primeng/calendar'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-receipt-report-page',
  standalone: true,
  imports: [DecimalPipe, DatePipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule],
  styles: [`
    .report-container { background: #f8fafc; min-height: 100vh; padding: 2rem; }
    .dark .report-container { background: #0f172a; }

    .page-header { margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; }
    .page-title { font-size: 1.75rem; font-weight: 800; color: #0f172a; letter-spacing: -0.02em; }
    .dark .page-title { color: white; }

    .filter-card {
      background: white; border-radius: 1rem; padding: 1.5rem;
      border: 1px solid rgba(15,23,42,0.08); box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06);
      margin-bottom: 2rem; display: flex; flex-wrap: wrap; gap: 1.5rem; align-items: flex-end;
    }
    .dark .filter-card { background: #1e293b; border-color: #334155; }

    .filter-group { display: flex; flex-direction: column; gap: 0.5rem; }
    .filter-label { font-size: 0.75rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }

    .table-card {
      background: white; border-radius: 1rem; overflow: hidden;
      border: 1px solid rgba(15,23,42,0.08); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
    }
    .dark .table-card { background: #1e293b; border-color: #334155; }

    ::ng-deep .premium-table .p-datatable-thead > tr > th {
      background: #f8fafc !important; color: #475569 !important;
      font-size: 0.75rem !important; font-weight: 700 !important;
      padding: 1rem 0.75rem !important; border-bottom: 2px solid #f1f5f9 !important;
    }
    ::ng-deep .dark .premium-table .p-datatable-thead > tr > th {
      background: #1e293b !important; color: #94a3b8 !important; border-color: #334155 !important;
    }

    ::ng-deep .premium-table .p-datatable-tbody > tr > td {
      padding: 1rem 0.75rem !important; font-size: 0.85rem !important;
      border-bottom: 1px solid #f1f5f9 !important;
    }
    ::ng-deep .dark .premium-table .p-datatable-tbody > tr > td { border-color: #334155 !important; }

    .badge {
      padding: 0.25rem 0.6rem; border-radius: 0.5rem; font-size: 0.7rem; font-weight: 700; text-transform: uppercase;
    }
    .badge-blue { background: #eff6ff; color: #2563eb; }
    .badge-emerald { background: #ecfdf5; color: #059669; }
  `],
  template: `
    <div class="report-container">
      <div class="page-header">
        <div>
          <div class="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">Financial Intelligence</div>
          <h1 class="page-title">Receipt Report</h1>
        </div>
        <div class="flex gap-3">
          <button pButton icon="pi pi-download" label="Export CSV" class="p-button-outlined p-button-secondary" (click)="exportCsv()"></button>
          <button pButton icon="pi pi-arrow-left" label="Back to Reports" class="p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <div class="filter-card">
        <div class="filter-group">
          <label class="filter-label">Customer</label>
          <p-dropdown [options]="customerOptions()" [(ngModel)]="filters.clientId" placeholder="All Customers" [showClear]="true" [filter]="true" styleClass="w-72" appendTo="body"></p-dropdown>
        </div>
        <div class="filter-group">
          <label class="filter-label">Billing Company</label>
          <p-dropdown [options]="companyOptions()" [(ngModel)]="filters.companyId" placeholder="All Companies" [showClear]="true" styleClass="w-72" appendTo="body"></p-dropdown>
        </div>
        <div class="filter-group">
          <label class="filter-label">Date Range</label>
          <div class="flex items-center gap-2">
            <p-calendar [(ngModel)]="filters.from" dateFormat="dd-mm-yy" [showIcon]="true" styleClass="w-40" appendTo="body"></p-calendar>
            <span class="text-slate-400">to</span>
            <p-calendar [(ngModel)]="filters.to" dateFormat="dd-mm-yy" [showIcon]="true" styleClass="w-40" appendTo="body"></p-calendar>
          </div>
        </div>
        <button pButton icon="pi pi-search" label="Filter Data" class="p-button-info px-6 h-12" (click)="loadData()" [loading]="loading()"></button>
      </div>

      <div class="table-card">
        <p-table #dt [value]="rows()" styleClass="premium-table" [loading]="loading()" [paginator]="true" [rows]="25" [showCurrentPageReport]="true"
                 currentPageReportTemplate="Showing {first} to {last} of {totalRecords} entries">
          <ng-template pTemplate="header">
            <tr>
              <th>Bill No</th>
              <th>Date</th>
              <th>Customer Name</th>
              <th class="text-right">Bill Amt</th>
              <th class="text-right">Received</th>
              <th class="text-right">TDS</th>
              <th class="text-right">Waived</th>
              <th>Receipt Date</th>
              <th>Mode</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td class="font-bold text-blue-600">{{ row.billNo }}</td>
              <td>{{ row.invoiceDate | date:'dd-MMM-yyyy' }}</td>
              <td class="font-semibold">{{ row.customerName }}</td>
              <td class="text-right font-bold">₹{{ row.billAmt | number:'1.2-2' }}</td>
              <td class="text-right font-black text-emerald-600">₹{{ row.receivedAmt | number:'1.2-2' }}</td>
              <td class="text-right text-slate-500">₹{{ row.tds | number:'1.2-2' }}</td>
              <td class="text-right text-slate-500">₹{{ row.waivedOff | number:'1.2-2' }}</td>
              <td>{{ row.receiptDate | date:'dd-MMM-yyyy' }}</td>
              <td>
                <span class="badge badge-blue">{{ row.mode }}</span>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="9" class="py-20 text-center text-slate-400 italic">
                <i class="pi pi-inbox text-4xl mb-3 block"></i>
                No receipt data found for the selected criteria.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceiptReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filters = {
    clientId: null,
    companyId: null,
    from: new Date(new Date().getFullYear(), 0, 1),
    to: new Date()
  }

  customerOptions = signal<any[]>([])
  companyOptions = signal<any[]>([])

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.fetchOptions()
    this.loadData()
  }

  fetchOptions() {
     this.http.get<{ items: any[] }>('/api/v1/clients', { params: { pageSize: '500' } })
       .pipe(takeUntilDestroyed(this.destroyRef))
       .subscribe(res => {
          this.customerOptions.set((res.items || []).map(c => ({ label: c.legalName, value: c.id })))
       })
     
     this.http.get<any[]>('/api/v1/billing/companies')
       .pipe(takeUntilDestroyed(this.destroyRef))
       .subscribe(res => {
          this.companyOptions.set((res || []).map(c => ({ label: c.name, value: c.id })))
       })
  }

  loadData() {
    this.loading.set(true)
    const params: any = {
      from: this.filters.from.toISOString(),
      to: this.filters.to.toISOString()
    }
    if (this.filters.clientId) params.clientId = this.filters.clientId
    if (this.filters.companyId) params.companyId = this.filters.companyId

    this.http.get<any[]>('/api/v1/insights/receipt-report', { params })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.rows.set(res || [])
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  exportCsv() {
    const data = this.rows()
    if (!data.length) return
    const headers = ['Bill No', 'Date', 'Customer', 'Bill Amt', 'Received', 'Mode', 'Ref No']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [r.billNo, r.invoiceDate, `"${r.customerName}"`, r.billAmt, r.receivedAmt, r.mode, r.insNo].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `receipt_report_${new Date().getTime()}.csv`
    link.click()
  }
}
