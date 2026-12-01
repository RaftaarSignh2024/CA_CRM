import { NgFor, NgIf, NgClass, DecimalPipe, DatePipe } from '@angular/common'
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
  selector: 'app-invoice-detailed-report-page',
  standalone: true,
  imports: [DecimalPipe, DatePipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-bar {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
      padding: 1rem;
    }
    .dark .filter-bar {
      background: #1e293b;
      border-color: #334155;
    }

    .filter-label {
      font-size: 11px;
      font-weight: 700;
      color: #334155;
      margin-right: 0.5rem;
    }
    .dark .filter-label {
      color: #94a3b8;
    }

    ::ng-deep .detailed-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.4rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .detailed-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .detailed-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.4rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .detailed-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .search-container {
       display: flex;
       align-items: center;
       gap: 0.5rem;
       background: white;
       border: 1px solid #e2e8f0;
       border-radius: 4px;
       padding: 0 0.5rem;
    }
    .dark .search-container {
       background: #1e293b;
       border-color: #334155;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Invoice Detailed Report</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Header -->
      <div class="mb-8 flex items-center justify-between">
        <div>
           <div class="flex items-center gap-2 mb-1">
              <i class="pi pi-list text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
           </div>
           <p class="text-sm text-slate-500">Invoice Detailed Report</p>
        </div>
        <div class="flex items-center gap-2">
           <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
           <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar flex flex-wrap items-center gap-4 mb-6 shadow-sm">
        <p-dropdown [options]="customerOptions()" [(ngModel)]="filters.clientId" placeholder="Select Customer" styleClass="w-56 border-slate-200" [showClear]="true" appendTo="body"></p-dropdown>
        <p-dropdown [options]="branchOptions" placeholder="All" styleClass="w-40 border-slate-200" appendTo="body"></p-dropdown>
        <p-dropdown [options]="typeOptions" placeholder="All Invoice" styleClass="w-40 border-slate-200" appendTo="body"></p-dropdown>
        
        <div class="flex items-center">
           <span class="filter-label">Period:</span>
           <div class="flex items-center gap-2">
              <p-calendar [(ngModel)]="filters.from" dateFormat="dd-mm-yy" styleClass="w-32" inputStyleClass="text-xs py-2" appendTo="body"></p-calendar>
              <p-calendar [(ngModel)]="filters.to" dateFormat="dd-mm-yy" styleClass="w-32" inputStyleClass="text-xs py-2" appendTo="body"></p-calendar>
           </div>
        </div>

        <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-info" (click)="exportCsv()"></button>
      </div>

      <!-- Search Container -->
      <div class="flex justify-end mb-4 px-2">
         <div class="search-container">
            <i class="pi pi-search text-slate-400 text-xs"></i>
            <input type="text" pInputText placeholder="Search..." class="p-inputtext-sm border-none shadow-none text-xs w-48" (input)="dt.filterGlobal($any($event.target).value, 'contains')">
         </div>
      </div>

      <!-- Table Grid -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table #dt [value]="rows()" styleClass="detailed-table" [loading]="loading()" [globalFilterFields]="['invoiceNo','customerName','invoiceDescription']">
          <ng-template pTemplate="header">
            <tr>
              <th>Invoice No</th>
              <th>Invoice Date</th>
              <th>Year</th>
              <th style="text-align: left !important; width: 200px">Customer Name</th>
              <th style="text-align: left !important; width: 200px">Invoice Description</th>
              <th>Credit Amt</th>
              <th>Debit Amt</th>
              <th>Invoice Amt</th>
              <th>Received Amt</th>
              <th>GST Amt</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td class="font-bold text-blue-600">{{ row.invoiceNo }}</td>
              <td>{{ row.invoiceDate | date:'dd-MM-yyyy' }}</td>
              <td>{{ row.year }}</td>
              <td style="text-align: left !important" class="font-semibold">{{ row.customerName }}</td>
              <td style="text-align: left !important" class="text-slate-500 italic">{{ row.invoiceDescription }}</td>
              <td>{{ row.creditAmt | number:'1.2-2' }}</td>
              <td>{{ row.debitAmt | number:'1.2-2' }}</td>
              <td class="font-bold">{{ row.invoiceAmt | number:'1.2-2' }}</td>
              <td class="text-emerald-600 font-bold">{{ row.receivedAmt | number:'1.2-2' }}</td>
              <td>{{ row.gstAmt | number:'1.2-2' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="10" class="py-20 text-center text-slate-400 italic">No data</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceDetailedReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filters = {
    clientId: null,
    from: new Date(new Date().getFullYear(), 0, 1),
    to: new Date()
  }

  customerOptions = signal<any[]>([])
  branchOptions = [{ label: 'All', value: 'ALL' }]
  typeOptions = [{ label: 'All Invoice', value: 'ALL' }]

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.fetchOptions()
    this.loadData()
  }

  fetchOptions() {
     this.http.get<any[]>('/api/v1/clients').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.customerOptions.set(res.map(c => ({ label: c.legalName, value: c.id })))
     })
  }

  loadData() {
    this.loading.set(true)
    const params: any = {
      from: this.filters.from.toISOString(),
      to: this.filters.to.toISOString()
    }
    if (this.filters.clientId) params.clientId = this.filters.clientId

    this.http.get<any[]>('/api/v1/insights/invoice-detailed', { params })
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
    const headers = ['Invoice No', 'Date', 'Customer', 'Description', 'Amount', 'GST']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [r.invoiceNo, r.invoiceDate, `"${r.customerName}"`, `"${r.invoiceDescription}"`, r.invoiceAmt, r.gstAmt].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'invoice_detailed_report.csv'
    link.click()
  }
}
