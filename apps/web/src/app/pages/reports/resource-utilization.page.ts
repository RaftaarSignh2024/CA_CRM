import { NgFor, NgIf } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { DropdownModule } from 'primeng/dropdown'

@Component({
  selector: 'app-resource-utilization-report-page',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, ButtonModule, DropdownModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    .util-card {
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 0.25rem;
      margin-bottom: 2rem;
      overflow: hidden;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .dark .util-card {
      background: #1e293b;
      border-color: #334155;
    }

    .util-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    .util-table th, .util-table td {
      border: 1px solid #e2e8f0;
      padding: 0.5rem;
      text-align: center;
    }
    .dark .util-table th, .dark .util-table td {
      border-color: #334155;
    }

    .header-label {
      background: #f8fafc;
      font-weight: 700;
      color: #334155;
      text-align: left !important;
      width: 150px;
    }
    .dark .header-label {
      background: #0f172a;
      color: #f1f5f9;
    }

    .row-label {
      background: #f8fafc;
      font-weight: 700;
      color: #64748b;
      text-align: left !important;
      padding-left: 1rem !important;
    }
    .dark .row-label {
      background: #1e293b;
      color: #94a3b8;
    }

    .month-header {
      background: #f1f5f9;
      font-weight: 800;
      color: #475569;
      text-transform: uppercase;
      font-size: 9px;
    }
    .dark .month-header {
      background: #334155;
      color: #cbd5e1;
    }

    .val-available { color: #64748b; }
    .val-worked { color: #334155; font-weight: 600; }
    .val-variance { color: #10b981; font-weight: 700; }
    .val-total { background: #f8fafc; font-weight: 800; color: #1e293b; }
    .dark .val-total { background: #0f172a; color: #f1f5f9; }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Resource Utilization Report</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Header -->
      <div class="flex items-center justify-between mb-8">
        <h1 class="text-sm font-bold text-slate-600 uppercase">Resource Utilization Report</h1>
        <div class="flex items-center gap-3">
           <p-dropdown [options]="yearOptions" [(ngModel)]="selectedYear" (onChange)="loadData()" styleClass="w-32 border-slate-200"></p-dropdown>
           <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-outlined p-button-success" (click)="onExport()"></button>
        </div>
      </div>

      <!-- Resource Utilization Cards -->
      <div *ngIf="loading()" class="flex flex-col gap-8">
         <div *ngFor="let i of [1,2]" class="util-card h-64 animate-pulse bg-slate-100"></div>
      </div>

      <div *ngIf="!loading()">
        <div *ngFor="let res of data()" class="util-card shadow-sm">
           <!-- Top Header Section -->
           <table class="util-table mb-0 border-b-0">
             <tr>
                <td class="header-label">Resource name</td>
                <td style="text-align: left !important" class="font-bold text-blue-600 uppercase">
                  {{ res.resourceName }} {{ res.designation ? '(' + res.designation + ')' : '' }}
                </td>
                <td class="header-label">Manager</td>
                <td style="text-align: left !important" class="font-medium text-slate-600">{{ res.manager }}</td>
                <td class="header-label">Tasks in-Hand</td>
                <td style="width: 100px" class="font-bold text-orange-600">{{ res.tasksInHand }}</td>
             </tr>
           </table>

           <!-- Data Grid -->
           <table class="util-table">
             <tr class="month-header">
                <td class="bg-white dark:bg-slate-900" style="border-top: none; border-left: none"></td>
                <td *ngFor="let m of res.months">{{ m.month }}</td>
                <td class="val-total">Total</td>
             </tr>
             <tr>
                <td class="row-label">Available Hrs.</td>
                <td *ngFor="let m of res.months" class="val-available">{{ m.available }}:00</td>
                <td class="val-total">{{ getTotal(res.months, 'available') }}:00</td>
             </tr>
             <tr>
                <td class="row-label">Hrs. worked</td>
                <td *ngFor="let m of res.months" class="val-worked">{{ formatHrs(m.worked) }}</td>
                <td class="val-total">{{ formatHrs(getTotal(res.months, 'worked')) }}</td>
             </tr>
             <tr>
                <td class="row-label">Hrs Variance</td>
                <td *ngFor="let m of res.months" class="val-variance" [class.text-red-500]="m.variance < 0">
                  {{ formatHrs(m.variance) }}
                </td>
                <td class="val-total">{{ formatHrs(getTotal(res.months, 'variance')) }}</td>
             </tr>
             <tr>
                <td class="row-label">Task Worked</td>
                <td *ngFor="let m of res.months">{{ m.tasks || '-' }}</td>
                <td class="val-total">{{ getTotal(res.months, 'tasks') }}</td>
             </tr>
             <tr>
                <td class="row-label">Leaves Taken</td>
                <td *ngFor="let m of res.months">{{ m.leaves || '-' }}</td>
                <td class="val-total">{{ getTotal(res.months, 'leaves') }}</td>
             </tr>
           </table>
        </div>
      </div>

      <div *ngIf="!loading() && data().length === 0" class="py-20 text-center text-slate-400 italic">
         No utilization data found for selected year.
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResourceUtilizationReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  selectedYear = 2024
  yearOptions = [
    { label: '2023-2024', value: 2023 },
    { label: '2024-2025', value: 2024 },
    { label: '2025-2026', value: 2025 }
  ]

  readonly data = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/insights/resource-utilization', { params: { year: this.selectedYear.toString() } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.data.set(res || [])
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  formatHrs(hrs: number): string {
    if (hrs === 0) return '-'
    const isNeg = hrs < 0
    const absHrs = Math.abs(hrs)
    const h = Math.floor(absHrs)
    const m = Math.round((absHrs - h) * 60)
    return `${isNeg ? '-' : ''}${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
  }

  getTotal(months: any[], field: string): number {
    return months.reduce((sum, m) => sum + (m[field] || 0), 0)
  }

  onExport() {
     const data = this.data()
     if (!data.length) return
     
     const headers = ['Resource', 'Manager', 'Available', 'Worked', 'Variance', 'Tasks', 'Leaves']
     const csvRows = [headers.join(',')]
     
     data.forEach(r => {
        const totalAvail = this.getTotal(r.months, 'available')
        const totalWorked = this.getTotal(r.months, 'worked')
        const totalVar = this.getTotal(r.months, 'variance')
        const totalTasks = this.getTotal(r.months, 'tasks')
        const totalLeaves = this.getTotal(r.months, 'leaves')
        
        csvRows.push([
           `"${r.resourceName}"`,
           `"${r.manager}"`,
           totalAvail,
           totalWorked,
           totalVar,
           totalTasks,
           totalLeaves
        ].join(','))
     })

     const csvContent = csvRows.join('\n')
     const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
     const url = URL.createObjectURL(blob)
     const link = document.createElement('a')
     link.href = url
     link.download = `resource_utilization_${this.selectedYear}.csv`
     link.click()
  }
}
