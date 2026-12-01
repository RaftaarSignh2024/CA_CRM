import { NgIf, CurrencyPipe } from '@angular/common'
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
  selector: 'app-customer-service-report-page',
  standalone: true,
  imports: [NgIf, CurrencyPipe, FormsModule, ButtonModule, DropdownModule, TableModule, TooltipModule],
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

    ::ng-deep .service-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .service-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .service-table .p-datatable-tbody > tr > td {
      padding: 0.75rem !important;
      font-size: 12px !important;
      border: 1px solid #e2e8f0 !important;
      text-align: center !important;
    }
    ::ng-deep .dark .service-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .client-cell {
      text-align: left !important;
      font-weight: 700;
      color: #334155;
      background: #f8fafc;
    }
    .dark .client-cell {
      color: #f1f5f9;
      background: #1e293b;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Customer Service Report</span>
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
              <i class="pi pi-briefcase text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
           </div>
           <p class="text-sm text-slate-500">Customer Service Report</p>
        </div>
        <div class="flex items-center gap-2">
           <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
           <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
        </div>
      </div>

      <!-- Filter & Export Row (Matches Image) -->
      <div class="flex items-center justify-end gap-3 mb-6">
        <p-dropdown [options]="groupOptions()" [(ngModel)]="selectedGroupId" placeholder="All Customer Group(s)" styleClass="w-64 border-slate-200" [showClear]="true" appendTo="body" (onChange)="loadData()"></p-dropdown>
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-info" (click)="exportCsv()"></button>
      </div>

      <!-- Table Grid -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table [value]="rows()" styleClass="service-table" [loading]="loading()" rowGroupMode="subheader" groupRowsBy="customer">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 60px">#</th>
              <th>Service</th>
              <th>Assigned Member</th>
              <th>Fees</th>
            </tr>
          </ng-template>
          
          <!-- Group Header (Customer Name) -->
          <ng-template pTemplate="groupheader" let-row>
            <tr pRowGroupHeader>
               <td colspan="4" class="client-cell">
                  <div class="flex items-center gap-2">
                     <i class="pi pi-user text-blue-500"></i>
                     <span>{{ row.customer }}</span>
                  </div>
               </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400 font-medium">{{ i + 1 }}</td>
              <td class="text-slate-900 dark:text-white font-semibold">{{ row.service }}</td>
              <td>
                <span *ngIf="row.assignedMember" class="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded text-[10px] font-bold">
                  {{ row.assignedMember }}
                </span>
                <span *ngIf="!row.assignedMember" class="text-slate-300 italic">Unassigned</span>
              </td>
              <td class="font-bold text-slate-700 dark:text-slate-200">
                {{ row.fees | currency:'INR':'symbol':'1.2-2' }}
              </td>
            </tr>
          </ng-template>
          
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="4" class="py-20 text-center text-slate-400 italic">No service mappings found.</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerServiceReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  selectedGroupId = null
  groupOptions = signal<any[]>([])

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.fetchOptions()
    this.loadData()
  }

  fetchOptions() {
     this.http.get<any[]>('/api/v1/client-groups').pipe(takeUntilDestroyed(this.destroyRef)).subscribe(res => {
        this.groupOptions.set(res.map(g => ({ label: g.name, value: g.id })))
     })
  }

  loadData() {
    this.loading.set(true)
    const params: any = {}
    if (this.selectedGroupId) params.groupId = this.selectedGroupId

    this.http.get<any[]>('/api/v1/insights/customer-service', { params })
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
    const headers = ['Customer', 'Service', 'Assigned Member', 'Fees']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [`"${r.customer}"`, r.service, r.assignedMember || 'Unassigned', r.fees].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'customer_service_report.csv'
    link.click()
  }
}
