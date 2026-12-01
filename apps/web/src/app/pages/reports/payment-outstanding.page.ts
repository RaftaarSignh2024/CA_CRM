import { NgFor, NgIf, NgClass, DecimalPipe, CurrencyPipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-payment-outstanding-report-page',
  standalone: true,
  imports: [DecimalPipe, FormsModule, ButtonModule, DropdownModule, TableModule, TooltipModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
      padding: 1.25rem;
    }
    .dark .filter-card {
      background: #1e293b;
      border-color: #334155;
    }

    .filter-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: #94a3b8;
      margin-bottom: 0.5rem;
      display: block;
    }

    ::ng-deep .outstanding-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 0.5rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .outstanding-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .outstanding-table .p-datatable-tbody > tr > td {
      padding: 0.6rem 0.5rem !important;
      font-size: 11px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .outstanding-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .outstanding-val {
      font-weight: 800;
      color: #ef4444;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Payment Outstanding Report</span>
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
              <i class="pi pi-money-bill text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
           </div>
           <p class="text-sm text-slate-500">Outstanding Payment Report</p>
        </div>
        <div class="flex items-center gap-2">
           <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
           <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
        </div>
      </div>

      <!-- Top Actions -->
      <div class="flex justify-end gap-2 mb-4">
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-outlined p-button-secondary"></button>
        <button pButton label="Customer Account summary" class="p-button-sm p-button-outlined p-button-success" (click)="router.navigateByUrl('/app/reports/customer-account-summary')"></button>
      </div>

      <!-- Filters Row -->
      <div class="filter-card flex flex-wrap items-center gap-6 mb-8 shadow-sm">
        <div class="flex-1 min-w-[250px]">
           <span class="filter-label">Select Account Manager</span>
           <p-dropdown [options]="managerOptions()" [(ngModel)]="filters.accountManagerId" placeholder="All Managers" styleClass="w-full border-slate-200" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
        <div class="flex-1 min-w-[250px]">
           <span class="filter-label">Select Customer Group</span>
           <p-dropdown [options]="groupOptions()" [(ngModel)]="filters.groupId" placeholder="All Groups" styleClass="w-full border-slate-200" [showClear]="true" appendTo="body"></p-dropdown>
        </div>
        
        <div class="flex items-center gap-2 pt-5">
           <button pButton icon="pi pi-search" label="Search" class="p-button-sm p-button-info" (click)="loadData()"></button>
           <button pButton icon="pi pi-refresh" label="Reset" class="p-button-sm p-button-outlined p-button-secondary" (click)="resetFilters()"></button>
        </div>
      </div>

      <!-- Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table [value]="rows()" styleClass="outstanding-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 50px">#</th>
              <th style="text-align: left !important; width: 350px">Customer</th>
              <th>Billing (₹)</th>
              <th>Payment Received (₹)</th>
              <th>TDS Deduction (₹)</th>
              <th>Waived off (₹)</th>
              <th>Outstanding (₹)</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400 font-medium">{{ i + 1 }}</td>
              <td style="text-align: left !important" class="font-bold text-slate-700 dark:text-slate-200">{{ row.name }}</td>
              <td>{{ row.billing | number:'1.2-2' }}</td>
              <td class="text-emerald-600 font-bold">{{ row.received | number:'1.2-2' }}</td>
              <td>{{ row.tds | number:'1.2-2' }}</td>
              <td>{{ row.waiver | number:'1.2-2' }}</td>
              <td class="outstanding-val">{{ row.outstanding | number:'1.2-2' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="7" class="py-20 text-center text-slate-400 italic">No Records Found !!</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentOutstandingReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  filters = {
    accountManagerId: null,
    groupId: null
  }

  managerOptions = signal<any[]>([])
  groupOptions = signal<any[]>([])

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.fetchOptions()
    this.loadData()
  }

  fetchOptions() {
     this.http.get<any[]>('/api/v1/users').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.managerOptions.set(res.map(u => ({ label: u.name, value: u.id })))
     })
     this.http.get<any[]>('/api/v1/client-groups').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.groupOptions.set(res.map(g => ({ label: g.name, value: g.id })))
     })
  }

  loadData() {
    this.loading.set(true)
    const params: any = {}
    if (this.filters.accountManagerId) params.accountManagerId = this.filters.accountManagerId
    if (this.filters.groupId) params.groupId = this.filters.groupId

    this.http.get<any[]>('/api/v1/insights/outstanding-payment', { params })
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
    this.filters = { accountManagerId: null, groupId: null }
    this.loadData()
  }
}
