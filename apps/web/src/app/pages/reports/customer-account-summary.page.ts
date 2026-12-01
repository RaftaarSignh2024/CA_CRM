import { DecimalPipe } from '@angular/common'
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
  selector: 'app-customer-account-summary-report-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-section {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
    }
    .dark .filter-section {
      background: #1e293b;
      border-color: #334155;
    }

    .filter-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr) auto;
      gap: 1px;
      background: #e2e8f0;
    }
    .dark .filter-grid {
       background: #334155;
    }
    .filter-cell {
      background: white;
      padding: 0.75rem;
    }
    .dark .filter-cell {
       background: #1e293b;
    }
    .filter-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: #64748b;
      margin-bottom: 0.5rem;
      text-align: center;
      display: block;
    }

    .info-note {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
      padding: 1.25rem;
      font-size: 11px;
      color: #64748b;
      line-height: 1.6;
    }
    .dark .info-note {
      background: #1e293b;
      border-color: #334155;
      color: #94a3b8;
    }

    ::ng-deep .account-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .account-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .account-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .account-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .outstanding-col {
      background: #fef2f2;
      color: #b91c1c;
      font-weight: 700;
    }
    .dark .outstanding-col {
      background: #450a0a;
      color: #fecaca;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Customer Account Summary</span>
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
              <i class="pi pi-wallet text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
           </div>
           <p class="text-sm text-slate-500">Customer Account Summary</p>
        </div>
        <div class="flex items-center gap-2">
           <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
           <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
        </div>
      </div>

      <!-- Top Buttons Row -->
      <div class="flex justify-end gap-2 mb-4">
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-outlined p-button-secondary"></button>
        <button pButton label="Group wise Outstanding Report" class="p-button-sm p-button-outlined p-button-success"></button>
      </div>

      <!-- Filter Matrix Header -->
      <div class="filter-section overflow-hidden shadow-sm mb-6">
         <div class="filter-grid">
            <div class="filter-cell">
               <span class="filter-label">Company</span>
               <p-dropdown [options]="companyOptions()" [(ngModel)]="filters.companyId" placeholder="Select Company" styleClass="w-full border-none shadow-none text-sm" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
            <div class="filter-cell">
               <span class="filter-label">Account Manager</span>
               <p-dropdown [options]="managerOptions()" [(ngModel)]="filters.accountManagerId" placeholder="Select Account Manager" styleClass="w-full border-none shadow-none text-sm" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
            <div class="filter-cell">
               <span class="filter-label">Customer</span>
               <p-dropdown [options]="customerOptions()" [(ngModel)]="filters.clientId" placeholder="Select Customer" styleClass="w-full border-none shadow-none text-sm" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
            <div class="filter-cell">
               <span class="filter-label">Customer Group</span>
               <p-dropdown [options]="groupOptions()" [(ngModel)]="filters.groupId" placeholder="Select Customer Group" styleClass="w-full border-none shadow-none text-sm" [showClear]="true" appendTo="body"></p-dropdown>
            </div>
            <div class="filter-cell">
               <span class="filter-label">Date Range</span>
               <div class="flex items-center gap-2">
                  <p-calendar [(ngModel)]="filters.from" dateFormat="dd-mm-yy" styleClass="w-full" inputStyleClass="border-none p-0 text-xs text-center" appendTo="body"></p-calendar>
                  <p-calendar [(ngModel)]="filters.to" dateFormat="dd-mm-yy" styleClass="w-full" inputStyleClass="border-none p-0 text-xs text-center" appendTo="body"></p-calendar>
               </div>
            </div>
            <div class="filter-cell flex flex-col justify-center items-center gap-1 bg-slate-50 dark:bg-slate-800">
               <button pButton icon="pi pi-search" label="Search" class="p-button-xs p-button-info w-full" (click)="loadData()"></button>
               <button pButton icon="pi pi-refresh" label="Reset" class="p-button-xs p-button-outlined p-button-secondary w-full" (click)="resetFilters()"></button>
            </div>
         </div>
      </div>

      <!-- Information Note -->
      <div class="info-note mb-8 shadow-sm">
         <ul class="list-disc list-inside space-y-2">
            <li>In below report <strong class="text-slate-900 dark:text-white">cost</strong> against customer includes your staff cost who have worked on task(s) and overall expenses booked against the corresponding client.</li>
            <li>Dates of each financial year starts on 1<sup>st</sup> April and ends on 31<sup>st</sup> March. Values are based on the dates on which task(s), bill(s), and receipt(s) created in ERPCA.</li>
            <li>Below statistics shows the salary calculated based on the hrs.(time) approved by managers for their team.</li>
            <li>Any un-approved or pending review time are not included in below statistics.</li>
         </ul>
      </div>

      <!-- Search Row -->
      <div class="flex items-center justify-between mb-4 px-2">
         <div class="flex items-center gap-2 text-xs text-slate-500 font-bold uppercase">
            Show 
            <select class="border border-slate-200 rounded px-1 py-0.5">
               <option selected>50</option>
            </select>
            entries
         </div>
         <div class="flex items-center gap-2">
            <span class="text-xs text-slate-500 font-bold uppercase tracking-wider">Search:</span>
            <input type="text" pInputText class="p-inputtext-sm w-48" (input)="dt.filterGlobal($any($event.target).value, 'contains')">
         </div>
      </div>

      <!-- Table Grid -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table #dt [value]="rows()" styleClass="account-table" [loading]="loading()" [globalFilterFields]="['name']">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th style="text-align: left !important; width: 250px">Customer Name</th>
              <th>Total Task(s)</th>
              <th>Agreed Fees (₹)</th>
              <th>Cost (₹)</th>
              <th>Billing (₹)</th>
              <th>Payment Received (₹)</th>
              <th>TDS Deduction (₹)</th>
              <th>Waived off (₹)</th>
              <th class="outstanding-col">Outstanding (₹)</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400 font-medium">{{ i + 1 }}</td>
              <td style="text-align: left !important" class="font-bold text-slate-700 dark:text-slate-200">{{ row.name }}</td>
              <td class="font-bold text-blue-600">{{ row.totalTasks }}</td>
              <td>{{ row.agreedFees | number:'1.2-2' }}</td>
              <td>{{ row.cost | number:'1.2-2' }}</td>
              <td>{{ row.billing | number:'1.2-2' }}</td>
              <td class="text-emerald-600 font-bold">{{ row.received | number:'1.2-2' }}</td>
              <td>{{ row.tds | number:'1.2-2' }}</td>
              <td>{{ row.waiver | number:'1.2-2' }}</td>
              <td class="outstanding-col">{{ row.outstanding | number:'1.2-2' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="10" class="py-20 text-center text-slate-400 italic">No Records Found !!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>

       <!-- Pagination Footer -->
       <div class="flex items-center justify-between mt-4 px-2">
         <div class="text-xs text-slate-500 font-medium">
            Showing {{ rows().length ? 1 : 0 }} to {{ rows().length }} of {{ rows().length }} entries
         </div>
         <div class="flex items-center gap-1">
            <button pButton label="Previous" class="p-button-sm p-button-link text-slate-400" disabled></button>
            <button pButton label="Next" class="p-button-sm p-button-link text-slate-400" disabled></button>
         </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerAccountSummaryReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filters = {
    companyId: null,
    accountManagerId: null,
    clientId: null,
    groupId: null,
    from: new Date(new Date().getFullYear(), 3, 1),
    to: new Date(new Date().getFullYear() + 1, 2, 31)
  }

  companyOptions = signal<any[]>([])
  managerOptions = signal<any[]>([])
  customerOptions = signal<any[]>([])
  groupOptions = signal<any[]>([])

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.fetchOptions()
    this.loadData()
  }

  fetchOptions() {
     this.http.get<any[]>('/api/v1/companies').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.companyOptions.set(res.map(c => ({ label: c.name, value: c.id })))
     })
     this.http.get<any[]>('/api/v1/users').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.managerOptions.set(res.map(u => ({ label: u.name, value: u.id })))
     })
     this.http.get<any[]>('/api/v1/clients').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.customerOptions.set(res.map(c => ({ label: c.legalName, value: c.id })))
     })
     this.http.get<any[]>('/api/v1/client-groups').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.groupOptions.set(res.map(g => ({ label: g.name, value: g.id })))
     })
  }

  loadData() {
    this.loading.set(true)
    const params: any = {
      from: this.filters.from.toISOString(),
      to: this.filters.to.toISOString()
    }
    if (this.filters.companyId) params.companyId = this.filters.companyId
    if (this.filters.accountManagerId) params.accountManagerId = this.filters.accountManagerId
    if (this.filters.clientId) params.clientId = this.filters.clientId
    if (this.filters.groupId) params.groupId = this.filters.groupId

    this.http.get<any[]>('/api/v1/insights/customer-account-summary', { params })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.rows.set(res || [])
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  resetFilters() {
    this.filters = {
      companyId: null,
      accountManagerId: null,
      clientId: null,
      groupId: null,
      from: new Date(new Date().getFullYear(), 3, 1),
      to: new Date(new Date().getFullYear() + 1, 2, 31)
    }
    this.loadData()
  }
}
