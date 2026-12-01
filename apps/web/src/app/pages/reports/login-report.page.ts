import { NgFor, NgIf, NgClass, DatePipe } from '@angular/common'
import { HttpClient } from '@angular/common/http'
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, OnInit } from '@angular/core'
import { Router } from '@angular/router'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { ButtonModule } from 'primeng/button'
import { TableModule } from 'primeng/table'

@Component({
  selector: 'app-login-report-page',
  standalone: true,
  imports: [NgIf, DatePipe, ButtonModule, TableModule],
  styles: [`
    .report-container {
      background: #f1f5f9;
      min-height: 100vh;
    }
    .dark .report-container {
      background: #0f172a;
    }

    ::ng-deep .login-table .p-datatable-thead > tr > th {
      background: #f8fafc !important;
      color: #64748b !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      padding: 0.75rem 1rem !important;
      border: 1px solid #e2e8f0 !important;
    }
    ::ng-deep .dark .login-table .p-datatable-thead > tr > th {
      background: #1e293b !important;
      border-color: #334155 !important;
    }

    ::ng-deep .login-table .p-datatable-tbody > tr > td {
      padding: 0.75rem 1rem !important;
      font-size: 12px !important;
      border: 1px solid #e2e8f0 !important;
      color: #475569;
    }
    ::ng-deep .dark .login-table .p-datatable-tbody > tr > td {
      border-color: #334155 !important;
      color: #cbd5e1;
    }

    .date-row {
      background: #f1f5f9 !important;
      font-weight: 800 !important;
      color: #1e293b !important;
      font-size: 11px !important;
    }
    .dark .date-row {
      background: #0f172a !important;
      color: #f1f5f9 !important;
    }

    .resource-name {
      color: #1e293b;
      font-weight: 600;
    }
    .dark .resource-name { color: #f1f5f9; }

    .designation {
      color: #94a3b8;
      font-size: 10px;
      margin-left: 0.5rem;
    }
  `],
  template: `
    <div class="report-container p-6">
      <!-- Breadcrumbs -->
      <div class="flex items-center justify-between mb-6">
        <div class="flex items-center gap-2 text-xs font-medium text-slate-500">
          <a href="javascript:void(0)" class="hover:text-blue-600 transition-colors cursor-pointer" (click)="router.navigateByUrl('/app/reports')">Reports</a>
          <i class="pi pi-chevron-right text-[10px]"></i>
          <span class="text-slate-900 dark:text-white font-bold">Login Report</span>
        </div>
        <div class="flex items-center gap-2">
          <button pButton icon="pi pi-graduation-cap" label="Learn" class="p-button-sm p-button-danger"></button>
          <button pButton icon="pi pi-arrow-left" label="Back" class="p-button-sm p-button-outlined p-button-secondary" (click)="router.navigateByUrl('/app/reports')"></button>
        </div>
      </div>

      <!-- Header -->
      <div class="flex items-center justify-between mb-8">
        <h1 class="text-sm font-bold text-slate-600 uppercase">Login Report</h1>
        <button pButton icon="pi pi-download" label="Export" class="p-button-sm p-button-success p-button-outlined" (click)="exportCsv()"></button>
      </div>

      <!-- Table -->
      <div class="app-card p-0 overflow-hidden shadow-sm border border-slate-200 dark:border-slate-800">
        <p-table [value]="rows()" rowGroupMode="subheader" groupRowsBy="date" styleClass="login-table" [loading]="loading()">
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 50px">#</th>
              <th>Resource</th>
              <th>Login Time</th>
              <th>Logout Time</th>
              <th>Duration</th>
              <th>Login IP</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="groupheader" let-row>
            <tr pRowGroupHeader class="date-row">
              <td colspan="6">
                {{ row.date }}
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row let-rowIndex="rowIndex">
            <tr>
              <td class="text-slate-400">{{ rowIndex + 1 }}</td>
              <td>
                <span class="resource-name">{{ row.resource }}</span>
                <span class="designation" *ngIf="row.designation">({{ row.designation }})</span>
              </td>
              <td>{{ row.loginAt | date:'hh mm a' }}</td>
              <td>{{ row.logoutAt ? (row.logoutAt | date:'hh mm a') : '-' }}</td>
              <td>
                <span *ngIf="!row.logoutAt" class="text-orange-500 font-medium">Logout not marked</span>
                <span *ngIf="row.logoutAt" class="text-emerald-500 font-medium">Logged out</span>
              </td>
              <td class="font-mono text-[10px] text-slate-500">{{ row.ip || 'Unknown' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="6" class="py-20 text-center text-slate-400 italic">No login data found.</td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginReportPageComponent implements OnInit {
  private readonly http = inject(HttpClient)
  readonly router = inject(Router)
  private readonly destroyRef = inject(DestroyRef)

  readonly rows = signal<any[]>([])
  readonly loading = signal(false)

  ngOnInit() {
    this.loadData()
  }

  loadData() {
    this.loading.set(true)
    this.http.get<any[]>('/api/v1/insights/login-report')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          // Add formatted date for grouping
          const formatted = (res || []).map(s => ({
            ...s,
            date: new Date(s.loginAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
          }))
          this.rows.set(formatted)
          this.loading.set(false)
        },
        error: () => this.loading.set(false)
      })
  }

  exportCsv() {
    const data = this.rows()
    if (!data.length) return
    const headers = ['Date', 'Resource', 'Login', 'Logout', 'IP']
    const csvContent = [
      headers.join(','),
      ...data.map(r => [r.date, r.resource, r.loginAt, r.logoutAt, r.ip].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'login_report.csv'
    link.click()
  }
}
