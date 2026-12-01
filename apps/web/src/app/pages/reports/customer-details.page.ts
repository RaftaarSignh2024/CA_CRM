import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-customer-details-report-page',
  standalone: true,
  imports: [FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, TooltipModule],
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
      padding: 1.25rem;
    }
    .dark .filter-bar {
      background: #1e293b;
      border-color: #334155;
    }

    ::ng-deep .customer-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .customer-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    ::ng-deep .customer-table .p-datatable-tbody > tr > td {
      padding: 0.75rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .customer-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .search-input {
      border: 1px solid #e2e8f0;
      border-radius: 4px;
      padding: 0.4rem 0.75rem;
      font-size: 12px;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Customer Details</span>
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
              <i class="pi pi-users text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
           </div>
           <p class="text-sm text-slate-500">Customer Details Report</p>
        </div>
        <div class="flex items-center gap-2">
           <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
           <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
        </div>
      </div>

      <!-- Floating Export (Matches Image) -->
      <div class="flex justify-end mb-4">
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-info" (click)="exportCsv()"></button>
      </div>

      <!-- Filters Row -->
      <div class="filter-bar flex flex-wrap items-center gap-4 mb-8 shadow-sm">
        <div class="flex-1 min-w-[200px]">
           <p-dropdown [options]="managerOptions()" [(ngModel)]="filters.accountManagerId" placeholder="Select Account Manager" styleClass="w-full border-slate-200" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
        <div class="flex-1 min-w-[200px]">
           <p-dropdown [options]="statusOptions" [(ngModel)]="filters.status" placeholder="Select Status" styleClass="w-full border-slate-200" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
        <div class="flex-1 min-w-[200px]">
           <p-dropdown [options]="groupOptions()" [(ngModel)]="filters.groupId" placeholder="Select Customer Group" styleClass="w-full border-slate-200" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
        
        <div class="flex items-center gap-2">
           <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
           <button pButton icon="pi pi-refresh" label="Reset" class="p-button-sm p-button-outlined p-button-secondary" (click)="resetFilters()"></button>
        </div>
      </div>

      <!-- Search & Page Size Row -->
      <div class="flex items-center justify-between mb-4 px-2">
         <div class="flex items-center gap-2 text-xs text-slate-500">
            Show 
            <select class="border border-slate-200 rounded px-1 py-0.5">
               <option>10</option>
               <option>25</option>
               <option selected>50</option>
               <option>100</option>
            </select>
            entries
         </div>
         <div class="flex items-center gap-2">
            <span class="text-xs text-slate-500">Search:</span>
            <input type="text" pInputText class="p-inputtext-sm w-48" (input)="dt.filterGlobal($any($event.target).value, 'contains')">
         </div>
      </div>

      <!-- Grid -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table #dt [value]="rows()" styleClass="customer-table" [loading]="loading()" [globalFilterFields]="['name','code','companyName','email']">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th>CUSTOMER UID</th>
              <th>Customer Code</th>
              <th>Customer Name</th>
              <th>Company Name</th>
              <th>Mobile Number</th>
              <th>Contact Number</th>
              <th>Account Manager</th>
              <th>Email ID</th>
              <th>Address</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400 font-medium">{{ i + 1 }}</td>
              <td class="font-mono text-[10px] text-blue-600">{{ row.customerUid }}</td>
              <td class="font-semibold">{{ row.code }}</td>
              <td class="text-slate-900 dark:text-white font-bold">{{ row.name }}</td>
              <td>{{ row.companyName }}</td>
              <td>{{ row.mobile }}</td>
              <td>{{ row.contactNumber }}</td>
              <td>
                <span class="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-400">
                  {{ row.accountManager }}
                </span>
              </td>
              <td class="text-blue-500">{{ row.email }}</td>
              <td class="max-w-[200px] truncate" [pTooltip]="row.address">{{ row.address }}</td>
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
         <div class="text-xs text-slate-500">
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
export class CustomerDetailsReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filters = {
    accountManagerId: null,
    status: null,
    groupId: null
  }

  managerOptions = signal<any[]>([])
  statusOptions = [
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Inactive', value: 'INACTIVE' },
    { label: 'Prospect', value: 'PROSPECT' }
  ]
  groupOptions = signal<any[]>([])

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.fetchOptions()
    this.loadData()
  }

  fetchOptions() {
     // Mocking option fetch for managers and groups from existing data
     this.http.get<any[]>('/api/v1/users').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(users => {
        this.managerOptions.set(users.map(u => ({ label: u.name, value: u.id })))
     })
     this.http.get<any[]>('/api/v1/client-groups').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(groups => {
        this.groupOptions.set(groups.map(g => ({ label: g.name, value: g.id })))
     })
  }

  loadData() {
    this.loading.set(true)
    const params: any = {}
    if (this.filters.accountManagerId) params.accountManagerId = this.filters.accountManagerId
    if (this.filters.status) params.status = this.filters.status
    if (this.filters.groupId) params.groupId = this.filters.groupId

    this.http.get<any[]>('/api/v1/insights/customer-report', { params })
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
    this.filters = { accountManagerId: null, status: null, groupId: null }
    this.loadData()
  }

  exportCsv() {
    const data = this.rows()
    if (!data.length) return
    const headers = ['UID', 'Code', 'Name', 'Company', 'Mobile', 'Manager', 'Email', 'Address']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [r.customerUid, r.code, r.name, r.companyName, r.mobile, r.accountManager, r.email, `"${r.address}"`].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'customer_details_report.csv'
    link.click()
  }
}
