import { DatePipe, NgFor, NgIf, DecimalPipe, NgClass } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { InputTextModule } from 'primeng/inputtext'
import { TableModule } from 'primeng/table'
import { CalendarModule } from 'primeng/calendar'
import { TooltipModule } from 'primeng/tooltip'

type ClientPick = { id: string; legalName: string }

@Component({
  selector: 'app-consolidated-task-report-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, DatePipe, DecimalPipe, FormsModule, ButtonModule, DropdownModule, InputTextModule, TableModule, CalendarModule, TooltipModule],
  styles: [`
    .report-container {
      background: #f8fafc;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .filter-section {
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
    }
    .dark .filter-section {
      background: #1e293b;
      border-color: #334155;
    }

    .filter-group {
      padding: 0.75rem 1rem;
      border-right: 1px solid #e2e8f0;
    }
    .dark .filter-group {
      border-color: #334155;
    }
    .filter-group:last-child {
      border-right: none;
    }

    .label-tag {
      font-size: 0.75rem;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
      margin-bottom: 0.5rem;
      text-align: center;
      display: block;
    }
    .dark .label-tag {
      color: #94a3b8;
    }

    .info-banner {
      background: #eff6ff;
      border-left: 4px solid #3b82f6;
      border-radius: 0.5rem;
      padding: 1rem;
      color: #1e40af;
      font-size: 0.85rem;
    }
    .dark .info-banner {
      background: #1e3a8a33;
      color: #93c5fd;
    }

    ::ng-deep .modern-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #475569 !important;
      font-size: 0.75rem !important;
      text-transform: uppercase !important;
      padding: 0.75rem !important;
    }
    .dark ::ng-deep .modern-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
    }

    .column-filter-input {
      width: 100%;
      font-size: 11px !important;
      padding: 0.4rem !important;
    }
  `],
  template: `
    <div class="report-container p-4">
      <!-- Top Action Bar -->
      <div class="app-card px-4 py-3 flex items-center justify-between mb-4">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Consolidated Task Report</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Content Area -->
      <div class="app-card p-6">
        <h1 class="text-base font-semibold text-slate-800 dark:text-slate-100 mb-4">Consolidated Task Report</h1>
        
        <!-- Filter Grid -->
        <div class="filter-section grid grid-cols-1 md:grid-cols-4 mb-6">
          <div class="filter-group">
            <label class="label-tag">Customer</label>
            <p-dropdown 
              styleClass="w-full" 
              [options]="clients()" 
              [(ngModel)]="selectedClient" 
              optionLabel="legalName" 
              optionValue="id" 
              placeholder="Select Customer"
              [showClear]="true"
              appendTo="body"
            ></p-dropdown>
          </div>
          
          <div class="filter-group">
            <label class="label-tag">Task Date</label>
            <p-calendar 
              [(ngModel)]="rangeDates" 
              selectionMode="range" 
              [readonlyInput]="true" 
              placeholder="01-04-2023 - 31-03-2024" 
              styleClass="w-full"
              appendTo="body"
            ></p-calendar>
          </div>

          <div class="filter-group grid grid-cols-2 gap-2">
            <div>
              <label class="label-tag">Task Status</label>
              <p-dropdown [options]="statusOptions" [(ngModel)]="status1" styleClass="w-full" appendTo="body"></p-dropdown>
            </div>
            <div>
              <label class="label-tag opacity-0">.</label>
              <p-dropdown [options]="statusOptions" [(ngModel)]="status2" styleClass="w-full" appendTo="body"></p-dropdown>
            </div>
          </div>

          <div class="filter-group">
            <label class="label-tag">Task Type</label>
            <p-dropdown [options]="typeOptions" [(ngModel)]="selectedType" styleClass="w-full" appendTo="body"></p-dropdown>
          </div>
        </div>

        <!-- Info Banner -->
        <div class="info-banner mb-6">
          <div class="flex flex-col gap-1">
            <div>- Below statistics shows the salary calculated based on the hrs.(time) approved by managers for their team.</div>
            <div>- Any un-approved or pending review time are not included in below statistics.</div>
          </div>
        </div>

        <!-- Table Toolbar -->
        <div class="flex items-center justify-end gap-3 mb-4">
           <button pButton icon="pi pi-cog" class="p-button-outlined p-button-secondary p-button-sm"></button>
           <div class="relative">
              <i class="pi pi-search absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
              <input pInputText class="w-full pl-10 p-inputtext-sm rounded-lg border-slate-200 w-64" placeholder="Search..." (input)="dt.filterGlobal($any($event.target).value, 'contains')" />
           </div>
        </div>

        <!-- Data Table -->
        <p-table #dt [value]="items()" [rows]="10" [paginator]="true" styleClass="modern-table" [globalFilterFields]="['taskId','customer','title']">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 50px">#</th>
              <th>Task ID <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Customer <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Task Title <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Workcategory <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Start Date <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>End Date <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Resource/Team <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Hrs Spent <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Assigned Hrs <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Task Fees <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Expenses <i class="pi pi-filter text-[10px] ml-1"></i></th>
              <th>Salary <i class="pi pi-filter text-[10px] ml-1"></i></th>
            </tr>
            <tr>
              <th><i class="pi pi-search text-[10px] text-slate-300"></i></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'taskId', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'customer', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'title', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'category', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'start', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'end', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'resource', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'spent', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'assigned', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'fees', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'expenses', 'contains')" /></th>
              <th><input pInputText class="column-filter-input p-inputtext-sm" (input)="dt.filter($any($event.target).value, 'salary', 'contains')" /></th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-item let-i="rowIndex">
            <tr>
              <td>{{ i + 1 }}</td>
              <td>{{ item.taskId }}</td>
              <td>{{ item.customer }}</td>
              <td>{{ item.title }}</td>
              <td>{{ item.category }}</td>
              <td>{{ item.start }}</td>
              <td>{{ item.end }}</td>
              <td>{{ item.resource }}</td>
              <td>{{ item.spent }}</td>
              <td>{{ item.assigned }}</td>
              <td>{{ item.fees | number }}</td>
              <td>{{ item.expenses | number }}</td>
              <td>{{ item.salary | number }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="13" class="text-center py-20 text-slate-400 italic">No data found.</td>
            </tr>
          </ng-template>
        </p-table>

        <div class="mt-4 flex items-center gap-2">
           <i class="pi pi-filter text-blue-600 text-xs"></i>
           <a href="javascript:void(0)" class="text-xs text-blue-600 font-bold uppercase hover:underline">Create Filter</a>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsolidatedTaskReportPageComponent {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly clients = signal<ClientPick[]>([])
  readonly items = signal<any[]>([])
  
  selectedClient: string | null = null
  rangeDates: Date[] | undefined
  status1 = 'All'
  status2 = 'All'
  selectedType = 'Uninvoiced Task(s)'

  readonly statusOptions = ['All', 'Open', 'WIP', 'Review', 'Closed']
  readonly typeOptions = ['Uninvoiced Task(s)', 'Invoiced Task(s)', 'All']

  constructor() {
    this.reloadClients()
    this.reloadList()
  }

  reloadClients() {
    this.http
      .get<{ items: ClientPick[] }>('/api/v1/clients', { params: { page: '1', pageSize: '500' } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.clients.set(res.items ?? []))
  }

  reloadList() {
    this.items.set([])
  }

  noop() {}
}
