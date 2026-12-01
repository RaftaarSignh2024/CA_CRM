import { NgFor, NgIf, NgClass } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, computed, inject, signal, OnInit } from '@angular/core'
import { DestroyRef } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'
import { TableModule } from 'primeng/table'
import { TooltipModule } from 'primeng/tooltip'

@Component({
  selector: 'app-attendance-register-report-page',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, ButtonModule, DropdownModule, TableModule, TooltipModule],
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
      padding: 1rem;
    }
    .dark .filter-card {
      background: #1e293b;
      border-color: #334155;
    }

    ::ng-deep .attendance-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 10px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.5rem 0.2rem !important;
      text-align: center !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .attendance-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      color: #94a3b8 !important;
      border-color: #334155 !important;
    }

    ::ng-deep .attendance-table .p-datatable-tbody > tr > td {
      padding: 0.4rem 0.2rem !important;
      font-size: 11px !important;
      text-align: center !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .attendance-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
    }

    .status-p { color: #10b981; font-weight: 700; } /* Present - Green */
    .status-a { color: #ef4444; font-weight: 700; } /* Absent - Red */
    .status-l { color: #f59e0b; font-weight: 700; } /* Leave - Orange */
    .status-w { color: #64748b; font-weight: 500; } /* Week Off - Slate */
    .status-h { color: #8b5cf6; font-weight: 500; } /* Holiday - Purple */

    .name-col {
      text-align: left !important;
      width: 220px;
      padding-left: 0.75rem !important;
      background: #f8fafc;
      font-weight: 600;
      color: #334155;
    }
    .dark .name-col { 
      background: #1e293b; 
      color: #f1f5f9;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      color: #64748b;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Action Bar -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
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
              <i class="pi pi-calendar text-blue-600 text-xl"></i>
               <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Reports</h1>
           </div>
           <p class="text-sm text-slate-500">Attendance Register</p>
        </div>
        <div class="flex items-center gap-2">
           <input type="checkbox" id="makeDefault" class="rounded border-slate-300">
           <label for="makeDefault" class="text-[10px] text-slate-500 uppercase font-bold">Make this page default</label>
        </div>
      </div>

      <!-- Filters Row (Matches Image) -->
      <div class="filter-card flex flex-wrap items-center gap-3 mb-8 shadow-sm">
        <p-dropdown [options]="monthOptions" [(ngModel)]="selectedMonth" styleClass="w-32 border-slate-200" appendTo="body"></p-dropdown>
        <p-dropdown [options]="teamOptions" [(ngModel)]="selectedTeam" styleClass="w-56 border-slate-200" appendTo="body"></p-dropdown>
        
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-info ml-auto" (click)="exportCsv()"></button>
        <button pButton icon="pi pi-eye" label="Export Preview" class="p-button-sm p-button-outlined p-button-success"></button>
      </div>

      <!-- Grid Matrix -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table [value]="rows()" styleClass="attendance-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 40px">#</th>
              <th class="name-col">Resource</th>
              <th *ngFor="let d of days" style="width: 32px">{{ d }}</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-i="rowIndex">
            <tr>
              <td class="text-slate-400 font-medium">{{ i + 1 }}</td>
              <td class="name-col">{{ row.name }}</td>
              <td *ngFor="let d of days" [ngClass]="{
                'status-p': row['d'+d] === 'P',
                'status-a': row['d'+d] === 'A',
                'status-l': row['d'+d] === 'L',
                'status-w': row['d'+d] === 'W',
                'status-h': row['d'+d] === 'H'
              }">
                {{ row['d'+d] }}
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td [attr.colspan]="days.length + 2" class="py-20 text-center text-slate-400 italic">
                No attendance records found for the selected period.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <!-- Status Legend -->
      <div class="mt-6 flex flex-wrap gap-6">
         <div class="legend-item"><span class="status-p">P</span> Present</div>
         <div class="legend-item"><span class="status-a">A</span> Absent</div>
         <div class="legend-item"><span class="status-l">L</span> Leave</div>
         <div class="legend-item"><span class="status-h">H</span> Holiday</div>
         <div class="legend-item"><span class="status-w">W</span> Week Off</div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceRegisterReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  selectedMonth = new Date().getMonth() + 1
  selectedYear = new Date().getFullYear()
  selectedTeam = 'All'

  readonly monthOptions = [
    { label: 'January', value: 1 }, { label: 'February', value: 2 },
    { label: 'March', value: 3 }, { label: 'April', value: 4 },
    { label: 'May', value: 5 }, { label: 'June', value: 6 },
    { label: 'July', value: 7 }, { label: 'August', value: 8 },
    { label: 'September', value: 9 }, { label: 'October', value: 10 },
    { label: 'November', value: 11 }, { label: 'December', value: 12 }
  ]
  readonly teamOptions = [
    { label: 'All Team Members', value: 'All' },
    { label: 'Only My Team Member', value: 'My' }
  ]

  readonly days = Array.from({ length: 31 }, (_, i) => i + 1)
  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    const params = { month: this.selectedMonth.toString(), year: this.selectedYear.toString() }
    this.http.get<any[]>('/api/v1/insights/attendance-register', { params })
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

    const headers = ['Resource', ...this.days.map(d => String(d))]
    const csvContent = [
      headers.join(','),
      ...data.map(row => [row.name, ...this.days.map(d => row['d'+d] || '')].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `attendance_register_${this.selectedMonth}_${this.selectedYear}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }
}
